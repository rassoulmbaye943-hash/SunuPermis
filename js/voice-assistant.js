/* SunuPermis — voix naturelle et conversation orale avec Raoul.
 * La reconnaissance et la synthèse passent par le backend : aucune clé API dans le navigateur.
 */
(function () {
  "use strict";

  if (window.SunuPermisVoice) return;

  var recording = false;
  var conversationActive = false;
  var speaking = false;
  var mediaStream = null;
  var audioContext = null;
  var processor = null;
  var silentGain = null;
  var audioSamples = [];
  var currentAudio = null;
  var currentAudioUrl = null;
  var speechToken = 0;
  var OUTPUT_RATE = 16000;
  var AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

  function byId(id) { return document.getElementById(id); }

  function setStatus(message) {
    var status = byId("raoulVoiceStatus");
    if (status) status.textContent = message;
  }

  function setVoiceButton(label, disabled) {
    var button = byId("raoulVoiceTalk");
    if (!button) return;
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    button.dataset.listening = recording ? "true" : "false";
    button.disabled = Boolean(disabled);
    button.setAttribute("aria-pressed", recording ? "true" : "false");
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
      .replace(/[\\u200B-\\u200D\\uFEFF]/g, "")
      .replace(/\\s+/g, " ")
      .trim();
  }

  function splitText(text, limit) {
    var clean = String(text || "").replace(/\\s+/g, " ").trim();
    if (!clean) return [];
    var chunks = [];
    var current = "";
    clean.split(/(?<=[.!?…])\\s+/).forEach(function (sentence) {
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

  function playSpeechChunk(chunk, language, token) {
    if (language !== "wo" && "speechSynthesis" in window && window.SpeechSynthesisUtterance) {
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
    if (language !== "wo") {
      return Promise.reject(new Error("La synthèse vocale française n'est pas prise en charge par ce navigateur."));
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
      currentAudioUrl = URL.createObjectURL(blob);
      currentAudio = new Audio(currentAudioUrl);
      return currentAudio.play().then(function () {
        return new Promise(function (resolve, reject) {
          currentAudio.addEventListener("ended", resolve, { once: true });
          currentAudio.addEventListener("error", function () {
            reject(new Error("La lecture audio a été interrompue."));
          }, { once: true });
        });
      });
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
        ? "Réponse terminée. Appuie sur le micro pour répondre à nouveau."
        : "Lecture terminée.");
      conversationActive = false;
      setVoiceButton("Parler à Raoul", false);
    } catch (error) {
      if (token !== speechToken) return;
      speaking = false;
      setStatus(error.message || "La lecture vocale a échoué.");
      conversationActive = false;
      setVoiceButton("Parler à Raoul", false);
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

  function stopRecordingAndTranscribe() {
    if (!recording) return;
    recording = false;
    setVoiceButton("Parler à Raoul", false);
    if (processor) {
      processor.disconnect();
      processor.onaudioprocess = null;
      processor = null;
    }
    if (silentGain) {
      silentGain.disconnect();
      silentGain = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(function (track) { track.stop(); });
      mediaStream = null;
    }
    var rate = audioContext ? audioContext.sampleRate : OUTPUT_RATE;
    var samples = new Float32Array(audioSamples.length);
    var position = 0;
    audioSamples.forEach(function (part) {
      samples.set(part, position);
      position += part.length;
    });
    audioSamples = [];
    if (audioContext) {
      audioContext.close().catch(function () {});
      audioContext = null;
    }
    if (!samples.length) {
      conversationActive = false;
      setVoiceButton("Parler à Raoul", false);
      setStatus("Je n’ai rien entendu. Réessaie en parlant un peu plus près du micro.");
      return;
    }
    setStatus("Je transcris ton message…");
    var audioBlob = encodeWav(samples, rate);
    fetch("/api/raoul/voice/transcribe?language=" + currentLanguage(), {
      method: "POST",
      headers: { "Content-Type": "audio/wav" },
      body: audioBlob
    }).then(async function (response) {
      var data = await response.json();
      if (!response.ok) throw new Error(data.erreur || "La transcription a échoué.");
      return data;
    }).then(function (data) {
      var transcript = normalizeTranscript(data.texte);
      if (!transcript) throw new Error("Je n’ai pas réussi à comprendre ton message.");
      setStatus("J’ai compris : « " + transcript + " »");
      if (window.SunuPermisRaoul && typeof window.SunuPermisRaoul.send === "function") {
        window.SunuPermisRaoul.send(transcript, { mode: "voice" });
      }
    }).catch(function (error) {
      conversationActive = false;
      setVoiceButton("Parler à Raoul", false);
      setStatus(error.message || "La transcription vocale a échoué.");
    });
  }

  async function beginRecording() {
    if (!conversationActive || recording || speaking) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AudioContextConstructor) {
      setStatus("La conversation vocale nécessite un navigateur récent et l’autorisation du microphone.");
      conversationActive = false;
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      audioContext = new AudioContextConstructor({ sampleRate: OUTPUT_RATE });
      await audioContext.resume();
      var source = audioContext.createMediaStreamSource(mediaStream);
      processor = audioContext.createScriptProcessor(4096, 1, 1);
      silentGain = audioContext.createGain();
      silentGain.gain.value = 0;
      audioSamples = [];
      processor.onaudioprocess = function (event) {
        if (!recording) return;
        audioSamples.push(new Float32Array(event.inputBuffer.getChannelData(0)));
      };
      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(audioContext.destination);
      recording = true;
      setVoiceButton("Terminer mon message vocal", false);
      setStatus(currentLanguage() === "wo"
        ? "Maa ngi déglu. Waxal ci wolof, te nga bësaat mikro bi boo noppee."
        : "Je t’écoute en français. Pour parler wolof, passe le site en WO, puis appuie de nouveau sur le micro pour terminer.");
    } catch (error) {
      if (mediaStream) mediaStream.getTracks().forEach(function (track) { track.stop(); });
      mediaStream = null;
      if (audioContext) audioContext.close().catch(function () {});
      audioContext = null;
      conversationActive = false;
      recording = false;
      setVoiceButton("Parler à Raoul", false);
      setStatus("Impossible d’accéder au microphone. Vérifie son autorisation dans ton navigateur.");
    }
  }

  function startVoiceConversation() {
    if (recording) {
      stopRecordingAndTranscribe();
      return;
    }
    if (conversationActive) {
      conversationActive = false;
      stopPlayback();
      setStatus("Conversation vocale arrêtée.");
      setVoiceButton("Parler à Raoul", false);
      return;
    }
    stopPlayback();
    conversationActive = true;
    beginRecording();
  }

  document.addEventListener("sp:sign-modal-opened", decoratePanel);
  window.addEventListener("sp:raoul-response", function (event) {
    var detail = event.detail || {};
    if (conversationActive && detail.text) {
      speakText(detail.text, "Raoul parle", detail.langue);
    }
  });

  function boot() {
    decoratePanel();
    setVoiceButton("Parler à Raoul", false);
  }

  window.SunuPermisVoice = {
    speak: speakText,
    stop: stopPlayback,
    readPanel: function () { readPanelAloud(byId("signModalContent")); },
    listenToRaoul: startVoiceConversation,
    supported: Boolean(AudioContextConstructor && navigator.mediaDevices),
    speechRecognitionSupported: Boolean(AudioContextConstructor && navigator.mediaDevices)
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
