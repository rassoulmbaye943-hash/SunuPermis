/* SunuPermis — voix naturelle et conversation orale avec Raoul.
 * La reconnaissance et la synthèse passent par le backend : aucune clé API dans le navigateur.
 */
(function () {
  "use strict";

  if (window.SunuPermisVoice) return;

  var recording = false;
  var recordingMode = null;
  var dictationProcessing = false;
  var mediaRecorder = null;
  var audioChunks = [];
  var microphoneStream = null;
  var conversationActive = false;
  var speaking = false;
  var mediaStream = null;
  var audioContext = null;
  var processor = null;
  var silentGain = null;
  var audioSamples = [];
  var currentAudio = null;
  var currentAudioUrl = null;
  var currentAudioSource = null;
  var speechToken = 0;

  function byId(id) { return document.getElementById(id); }

  function setStatus(message) {
    var status = byId("raoulVoiceStatus");
    if (status) status.textContent = message;
  }

  function setVoiceButton(label, disabled) {
    var button = byId("raoulVoiceTalk");
    var dictating = recording && recordingMode === "dictation";
    var conversing = recording && recordingMode === "conversation";
    var micIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg>';
    var stopIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
    if (button) {
      button.setAttribute("aria-label", dictating ? "Arrêter la dictée vocale" : "Dicter un message");
      button.setAttribute("title", dictating ? "Arrêter la dictée vocale" : "Dicter un message");
      button.dataset.listening = dictating ? "true" : "false";
      button.classList.toggle("is-recording", dictating);
      button.disabled = Boolean(disabled);
      button.setAttribute("aria-pressed", dictating ? "true" : "false");
      button.innerHTML = dictating ? stopIcon : micIcon;
    }
    var voiceMic = byId("raoulVoiceMic");
    if (voiceMic) {
      voiceMic.classList.toggle("is-recording", conversing);
      voiceMic.setAttribute("aria-label", conversing ? "Terminer et envoyer mon message vocal" : "Parler");
      voiceMic.innerHTML = conversing ? stopIcon : micIcon;
    }
    setConversationButtonState();
  }

  function currentLanguage() {
    try {
      return localStorage.getItem("sp_lang") === "wo" ? "wo" : "fr";
    } catch (error) {
      return document.documentElement.lang === "wo" ? "wo" : "fr";
    }
  }

  function normalizeTranscript(text) {
    return String(text || "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitText(text, limit) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var chunks = [];
    var current = "";
    clean.split(/(?<=[.!?…])\s+/).forEach(function (sentence) {
      var part = sentence.trim();
      while (part.length > limit) {
        var cut = part.lastIndexOf(" ", limit);
        if (cut < Math.floor(limit * 0.55)) cut = limit;
        if (current) {
          chunks.push(current);
          current = "";
        }
        chunks.push(part.slice(0, cut).trim());
        part = part.slice(cut).trim();
      }
      if (!part) return;
      if ((current + " " + part).trim().length <= limit) {
        current = (current + " " + part).trim();
      } else {
        if (current) chunks.push(current);
        current = part;
      }
    });
    if (current) chunks.push(current);
    return chunks;
  }

  function stopPlayback() {
    speechToken += 1;
    speaking = false;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (currentAudioSource) {
      try { currentAudioSource.stop(); } catch (error) {}
      try { currentAudioSource.disconnect(); } catch (error) {}
      currentAudioSource = null;
    }
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = "";
      currentAudio = null;
    }
    if (currentAudioUrl) {
      URL.revokeObjectURL(currentAudioUrl);
      currentAudioUrl = null;
    }
  }

  // Déverrouille la sortie audio pendant le clic utilisateur. Sur iOS/Safari,
  // la lecture déclenchée après plusieurs requêtes réseau peut sinon être bloquée.
  function unlockAudioOutput() {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      if (!audioContext || audioContext.state === "closed") audioContext = new AudioContextClass();
      if (audioContext.state === "suspended") audioContext.resume().catch(function () {});
      var silence = audioContext.createBuffer(1, 1, audioContext.sampleRate);
      var source = audioContext.createBufferSource();
      source.buffer = silence;
      source.connect(audioContext.destination);
      source.start(0);
    } catch (error) {
      // Le lecteur HTMLAudio reste disponible comme solution de repli.
    }
  }

  async function playAudioBlob(blob, token) {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      try {
        if (!audioContext || audioContext.state === "closed") audioContext = new AudioContextClass();
        if (audioContext.state === "suspended") await audioContext.resume();
        var bytes = await blob.arrayBuffer();
        var decoded = await audioContext.decodeAudioData(bytes.slice(0));
        if (token !== speechToken) return;
        return await new Promise(function (resolve, reject) {
          var source = audioContext.createBufferSource();
          source.buffer = decoded;
          source.connect(audioContext.destination);
          currentAudioSource = source;
          source.onended = function () {
            if (currentAudioSource === source) currentAudioSource = null;
            resolve();
          };
          try {
            source.start(0);
          } catch (error) {
            currentAudioSource = null;
            reject(error);
          }
        });
      } catch (error) {
        if (token !== speechToken) return;
        // Si Web Audio n'est pas utilisable, on essaie le lecteur natif.
      }
    }
    if (token !== speechToken) return;
    currentAudioUrl = URL.createObjectURL(blob);
    currentAudio = new Audio(currentAudioUrl);
    return new Promise(function (resolve, reject) {
      var audio = currentAudio;
      audio.addEventListener("ended", resolve, { once: true });
      audio.addEventListener("error", function () {
        reject(new Error("La lecture audio a été interrompue."));
      }, { once: true });
      audio.play().catch(reject);
    });
  }

  function playSpeechChunk(chunk, language, token) {
    function playInBrowserFrench() {
      if (!window.SpeechSynthesisUtterance || !("speechSynthesis" in window)) {
        return Promise.reject(new Error("La synthèse vocale française n'est pas prise en charge par ce navigateur."));
      }
      return new Promise(function (resolve, reject) {
        var utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = "fr-FR";
        utterance.rate = 0.96;
        var voices = window.speechSynthesis.getVoices();
        var frenchVoice = voices.find(function (voice) {
          return /^fr(-|_)/i.test(voice.lang || "");
        });
        if (frenchVoice) utterance.voice = frenchVoice;
        utterance.onend = resolve;
        utterance.onerror = function (event) {
          reject(new Error(event.error === "canceled" ? "Lecture interrompue." : "La voix française du navigateur est indisponible."));
        };
        if (token !== speechToken) return resolve();
        window.speechSynthesis.speak(utterance);
      });
    }

    return fetch("/api/raoul/voice/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: chunk, language: language })
    }).then(async function (response) {
      if (!response.ok) {
        var errorData = {};
        try { errorData = await response.json(); } catch (error) {}
        throw new Error(errorData.erreur || "La voix de Raoul est indisponible.");
      }
      return response.blob();
    }).then(function (blob) {
      if (token !== speechToken) return;
      return playAudioBlob(blob, token);
    }).catch(function (error) {
      if (token !== speechToken) return;
      if (language === "fr") return playInBrowserFrench();
      throw error;
    });
  }

  async function speakText(text, label, language) {
    var lang = language === "wo" ? "wo" : language === "fr" ? "fr" : currentLanguage();
    var chunks = splitText(text, lang === "wo" ? 180 : 290);
    if (!chunks.length) return;
    stopPlayback();
    var token = speechToken;
    speaking = true;
    setStatus((label || "Raoul parle") + "…");
    try {
      for (var index = 0; index < chunks.length; index += 1) {
        if (token !== speechToken) return;
        await playSpeechChunk(chunks[index], lang, token);
        if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
        currentAudio = null;
        currentAudioUrl = null;
      }
      if (token !== speechToken) return;
      speaking = false;
      setStatus(conversationActive
        ? "Raoul a terminé. Je t’écoute…"
        : "Lecture terminée.");
      setVoiceButton("Parler à Raoul", false);
      updateVoiceExperience(speaking ? "speaking" : "listening");
      if (conversationActive) {
        window.setTimeout(function () {
          if (conversationActive && !recording) beginRecording();
        }, 450);
      } else {
        closeVoiceExperience();
      }
    } catch (error) {
      if (token !== speechToken) return;
      speaking = false;
      setStatus(error.message || "La lecture vocale a échoué.");
      setVoiceButton("Parler à Raoul", false);
      if (recordingMode === "conversation") {
        recordingMode = null;
        updateVoiceExperience("error");
        setStatus("La lecture vocale a échoué. Appuie sur le microphone pour réessayer, ou sur ✕ pour terminer.");
        setConversationButtonState();
      } else {
        recordingMode = null;
        dictationProcessing = false;
      }
    }
  }

  function cloneReadable(root) {
    if (!root) return "";
    var clone = root.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,button,input,textarea,select,option,.sp-voice-inline,.sr-only,[aria-hidden=\"true\"]").forEach(function (node) {
      node.remove();
    });
    var text = typeof clone.innerText === "string" ? clone.innerText : clone.textContent;
    return String(text || "").replace(/\\s+/g, " ").trim();
  }

  function cleanSentenceLabel(text) {
    return String(text || "").replace(/[.!?…]+$/g, "").trim();
  }

  function readPanelAloud(element) {
    var panel = element || byId("signModalContent");
    if (!panel) return;
    var parts = [];
    var title = panel.querySelector("#signModalTitle");
    if (title && title.textContent.trim()) parts.push("Panneau : " + cleanSentenceLabel(title.textContent) + ".");
    panel.querySelectorAll(".sign-detail-block").forEach(function (block) {
      var heading = block.querySelector("strong");
      var headingText = heading ? cleanSentenceLabel(heading.textContent.replace(/^[^A-Za-zÀ-ÿ]+/, "")) : "";
      if (!headingText || /^source$/i.test(headingText) || /à retenir/i.test(headingText)) return;
      var paragraphs = Array.from(block.querySelectorAll("p"))
        .map(function (paragraph) { return paragraph.textContent.replace(/\\s+/g, " ").trim(); })
        .filter(Boolean);
      if (paragraphs.length) parts.push(headingText + ". " + paragraphs.join(" "));
    });
    speakText(parts.join(" "), "Lecture de la fiche", currentLanguage());
  }

  function decoratePanel() {
    var target = byId("signModalContent");
    if (!target || target.querySelector(".sp-voice-inline")) return;
    target.classList.add("sp-voice-readable");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "sp-voice-inline";
    button.setAttribute("aria-label", "Lire la fiche du panneau à haute voix");
    button.innerHTML = '<span aria-hidden="true">◖</span> Écouter';
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      readPanelAloud(target);
    });
    if (target.firstElementChild) {
      target.insertBefore(button, target.firstElementChild.nextElementSibling || target.firstElementChild);
    } else {
      target.appendChild(button);
    }
  }

  function resample(samples, inputRate, outputRate) {
    if (inputRate === outputRate) return samples;
    var ratio = inputRate / outputRate;
    var length = Math.round(samples.length / ratio);
    var result = new Float32Array(length);
    for (var i = 0; i < length; i += 1) {
      var position = i * ratio;
      var left = Math.floor(position);
      var right = Math.min(left + 1, samples.length - 1);
      var fraction = position - left;
      result[i] = samples[left] * (1 - fraction) + samples[right] * fraction;
    }
    return result;
  }

  function encodeWav(samples, sampleRate) {
    var pcm = resample(samples, sampleRate, OUTPUT_RATE);
    var buffer = new ArrayBuffer(44 + pcm.length * 2);
    var view = new DataView(buffer);
    function writeString(offset, value) {
      for (var i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
    }
    writeString(0, "RIFF");
    view.setUint32(4, 36 + pcm.length * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, OUTPUT_RATE, true);
    view.setUint32(28, OUTPUT_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, pcm.length * 2, true);
    var offset = 44;
    for (var j = 0; j < pcm.length; j += 1) {
      var sample = Math.max(-1, Math.min(1, pcm[j]));
      view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true);
      offset += 2;
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  function releaseMicrophone() {
    if (microphoneStream) {
      microphoneStream.getTracks().forEach(function (track) { track.stop(); });
      microphoneStream = null;
    }
    mediaRecorder = null;
    audioChunks = [];
  }

  async function transcribeRecording(blob, mode) {
    if (!blob || blob.size < 1200) {
      setStatus("Je n’ai pas entendu de message. Réessaie en parlant un peu plus longtemps.");
      if (mode === "conversation" && conversationActive) window.setTimeout(function () { beginRecording("conversation"); }, 500);
      recordingMode = null;
      if (mode === "dictation") {
        dictationProcessing = false;
        setVoiceButton("Dicter un message", false);
      }
      return;
    }
    setStatus("Je transcris ton message…");
    updateVoiceExperience("processing");
    try {
      var response = await fetch("/api/raoul/voice/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": blob.type || "audio/webm"
        },
        body: blob
      });
      var data = await response.json();
      if (!response.ok || !data.text) {
        throw new Error(data.erreur || "Je n’ai pas réussi à comprendre ton message.");
      }
      var transcript = normalizeTranscript(data.text);
      if (mode === "dictation") {
        var input = byId("raoulInput");
        if (input) {
          input.value = (input.value ? input.value.replace(/\s+$/, "") + " " : "") + transcript;
          input.focus();
        }
        setStatus("Transcription prête. Tu peux la relire puis l’envoyer.");
        recordingMode = null;
        dictationProcessing = false;
        setVoiceButton("Dicter un message", false);
        return;
      }
      setStatus("J’ai compris : « " + transcript + " »");
      if (window.SunuPermisRaoul && typeof window.SunuPermisRaoul.send === "function") {
        // La langue renvoyée par Scribe décrit ce qui a réellement été parlé,
        // contrairement à la langue de l’interface qui peut rester en français.
        var transcriptLanguage = data.langue === "wo" || data.langue === "wol" ? "wo" : data.langue === "fr" || data.langue === "fra" ? "fr" : "";
        window.SunuPermisRaoul.send(transcript, {
          mode: "voice",
          langue: transcriptLanguage || undefined
        });
      } else {
        throw new Error("La discussion avec Raoul n’est pas encore prête.");
      }
    } catch (error) {
      setStatus(error.message || "La transcription a échoué. Réessaie.");
      if (mode === "dictation") {
        dictationProcessing = false;
        recordingMode = null;
        setVoiceButton("Dicter un message", false);
        return;
      }
      recordingMode = null;
      updateVoiceExperience("error");
      setStatus((error.message || "La transcription a échoué.") + " Appuie sur le microphone pour réessayer, ou sur ✕ pour terminer.");
      setConversationButtonState();
    }
  }

  function stopRecordingAndTranscribe() {
    if (!recording || !mediaRecorder) return;
    recording = false;
    setStatus(recordingMode === "dictation" ? "Je termine la dictée…" : "Je termine et j’envoie ton message…");
    updateVoiceExperience("processing");
    setVoiceButton(recordingMode === "dictation" ? "Arrêter la dictée vocale" : "Terminer et envoyer mon message vocal", false);
    try {
      if (mediaRecorder.state !== "inactive") mediaRecorder.stop();
    } catch (error) {
      releaseMicrophone();
      recording = false;
      recordingMode = null;
      setStatus("Impossible de terminer l’enregistrement. Appuie sur le microphone pour réessayer.");
      if (conversationActive) updateVoiceExperience("error");
    }
  }

  async function beginRecording(mode) {
    mode = mode || "conversation";
    if ((mode === "conversation" && !conversationActive) || recording || speaking || requeteEnCoursVoice()) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      setStatus("L’enregistrement vocal n’est pas pris en charge par ce navigateur. Essaie avec Chrome ou Edge à jour.");
      if (mode === "conversation") {
        updateVoiceExperience("error");
        setStatus("L’enregistrement vocal n’est pas pris en charge ici. Essaie un navigateur récent, ou termine avec ✕.");
        setConversationButtonState();
      } else {
        recordingMode = null;
        dictationProcessing = false;
        setVoiceButton("Dicter un message", false);
      }
      return;
    }
    try {
      microphoneStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      if (mode === "conversation" && !conversationActive) { releaseMicrophone(); return; }
      var mimeTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
      var mimeType = mimeTypes.find(function (type) {
        return window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(type);
      });
      mediaRecorder = mimeType
        ? new MediaRecorder(microphoneStream, { mimeType: mimeType })
        : new MediaRecorder(microphoneStream);
      audioChunks = [];
      mediaRecorder.addEventListener("dataavailable", function (event) {
        if (event.data && event.data.size) audioChunks.push(event.data);
      });
      var recorderInstance = mediaRecorder;
      recorderInstance.addEventListener("stop", function () {
        var type = recorderInstance.mimeType || "audio/webm";
        var blob = new Blob(audioChunks, { type: type });
        var completedMode = recordingMode;
        releaseMicrophone();
        // Si l'utilisateur termine explicitement la conversation pendant
        // l'enregistrement, ne pas envoyer un message vocal après fermeture.
        if (completedMode === "conversation" && !conversationActive) return;
        transcribeRecording(blob, completedMode);
      }, { once: true });
      mediaRecorder.start();
      recording = true;
      recordingMode = mode;
      setVoiceButton(mode === "dictation" ? "Arrêter la dictée vocale" : "Terminer et envoyer mon message vocal", false);
      setStatus(mode === "dictation"
        ? "Je t’écoute. Appuie de nouveau pour terminer la dictée."
        : currentLanguage() === "wo"
          ? "Maa ngi déglu la. Bësaat ci mikro bi ngir yónnee sa wax."
          : "Je t’écoute. Appuie de nouveau pour envoyer ton message.");
      if (mode === "conversation") updateVoiceExperience("listening");
    } catch (error) {
      releaseMicrophone();
      recording = false;
      setVoiceButton("Dicter un message", false);
      setStatus(error && error.name === "NotAllowedError"
        ? "Autorise l’accès au microphone pour utiliser la fonction vocale."
        : "Impossible d’accéder au microphone. Vérifie les autorisations de ton appareil.");
      if (mode === "conversation") {
        recordingMode = null;
        updateVoiceExperience("error");
        setStatus((error && error.name === "NotAllowedError"
          ? "Autorise l’accès au microphone dans les réglages de ton appareil."
          : "Impossible d’accéder au microphone. Vérifie les autorisations.") + " Tu peux réessayer sans fermer la conversation.");
        setConversationButtonState();
      } else {
        recordingMode = null;
        dictationProcessing = false;
      }
    }
  }

  function setConversationButtonState() {
    var button = byId("raoulVoiceConversation");
    if (!button) return;
    button.classList.toggle("is-active", conversationActive);
    button.setAttribute("aria-pressed", conversationActive ? "true" : "false");
    button.setAttribute("aria-label", conversationActive ? "Terminer la conversation vocale" : "Démarrer une conversation vocale avec Raoul");
    button.title = conversationActive ? "Terminer la conversation vocale" : "Conversation vocale";
  }

  function startDictation() {
    if (recording && recordingMode === "dictation") {
      stopRecordingAndTranscribe();
      return;
    }
    if (recording || dictationProcessing || conversationActive || speaking) return;
    dictationProcessing = true;
    recordingMode = "dictation";
    beginRecording("dictation").finally(function () {
      if (!recording && recordingMode === "dictation") dictationProcessing = false;
    });
  }

  function requeteEnCoursVoice() {
    return Boolean(document.querySelector("#raoulTyping:not([hidden])"));
  }

  function updateVoiceExperience(state) {
    var screen = byId("raoulVoiceExperience");
    var label = byId("raoulVoiceModeStatus");
    if (!screen) return;
    screen.dataset.state = state;
    if (label) {
      var labels = {
        listening: "Je t’écoute…",
        processing: "Je prépare ta réponse…",
        speaking: "Raoul parle…",
        error: "La voix a rencontré un problème."
      };
      label.textContent = labels[state] || "Conversation vocale";
    }
  }

  function closeVoiceExperience() {
    var screen = byId("raoulVoiceExperience");
    if (screen) screen.hidden = true;
    var panel = byId("raoulPanel");
    if (panel) panel.classList.remove("raoul-voice-mode");
  }

  function handleVoiceMicClick() {
    if (!conversationActive) return;
    if (recording && recordingMode === "conversation") {
      stopRecordingAndTranscribe();
      return;
    }
    if (!recording && !speaking && !requeteEnCoursVoice()) {
      beginRecording("conversation");
    }
  }

  function startVoiceConversation() {
    if (recording && recordingMode === "conversation") {
      stopRecordingAndTranscribe();
      return;
    }
    if (conversationActive) {
      conversationActive = false;
      if (mediaRecorder && mediaRecorder.state !== "inactive") { try { mediaRecorder.stop(); } catch (error) {} }
      releaseMicrophone();
      stopPlayback();
      setStatus("Conversation vocale terminée.");
      setVoiceButton("Dicter un message", false);
      setConversationButtonState();
      closeVoiceExperience();
      return;
    }
    stopPlayback();
    unlockAudioOutput();
    var screen = byId("raoulVoiceExperience");
    if (screen) screen.hidden = false;
    var panel = byId("raoulPanel");
    if (panel) panel.classList.add("raoul-voice-mode");
    conversationActive = true;
    setConversationButtonState();
    updateVoiceExperience("listening");
    beginRecording("conversation");
  }

  document.addEventListener("sp:sign-modal-opened", decoratePanel);
  document.addEventListener("click", function (event) {
    if (event.target && event.target.closest && event.target.closest("#raoulVoiceMic")) {
      handleVoiceMicClick();
    }
    if (event.target && event.target.closest && event.target.closest("#raoulVoiceEnd")) {
      conversationActive = false;
      if (mediaRecorder && mediaRecorder.state !== "inactive") { try { mediaRecorder.stop(); } catch (error) {} }
      releaseMicrophone();
      stopPlayback();
      setVoiceButton("Dicter un message", false);
      setConversationButtonState();
      closeVoiceExperience();
      setStatus("Conversation vocale terminée.");
    }
  });

  window.addEventListener("sp:raoul-response", function (event) {
    var detail = event.detail || {};
    if (conversationActive && detail.text) {
      speakText(detail.text, "Raoul parle", detail.langue);
    }
  });

  function boot() {
    decoratePanel();
    setVoiceButton("Dicter un message", false);
    setConversationButtonState();
  }

  window.SunuPermisVoice = {
    speak: speakText,
    stop: stopPlayback,
    readPanel: function () { readPanelAloud(byId("signModalContent")); },
    listenToRaoul: startVoiceConversation,
    dictateToRaoul: startDictation,
    supported: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    speechRecognitionSupported: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
