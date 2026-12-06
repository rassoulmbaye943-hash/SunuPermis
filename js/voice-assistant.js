/* SunuPermis — lecture vocale des fiches de panneaux et conversation avec Raoul.
 * La synthèse et la reconnaissance restent côté navigateur ; l'API Raoul reste côté serveur.
 */
(function () {
  "use strict";

  if (window.SunuPermisVoice) return;

  var synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var utteranceChunks = [];
  var chunkIndex = 0;
  var speaking = false;
  var listening = false;
  var voiceConversation = false;
  var recognition = null;
  var selectedVoice = null;
  var maxChunkLength = 360;

  function byId(id) {
    return document.getElementById(id);
  }

  function setStatus(message) {
    var status = byId("raoulVoiceStatus");
    if (status) status.textContent = message;
  }

  function setVoiceButton(label, disabled) {
    var button = byId("raoulVoiceTalk");
    if (!button) return;
    // Conserver le SVG : le libellé est exposé via les attributs accessibles.
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    button.dataset.listening = listening ? "true" : "false";
    button.disabled = Boolean(disabled);
    button.setAttribute("aria-pressed", listening ? "true" : "false");
  }

  function chooseVoice() {
    if (!synth || selectedVoice) return selectedVoice;
    var voices = synth.getVoices ? synth.getVoices() : [];
    selectedVoice = voices.find(function (voice) {
      return /^fr(-|_)/i.test(voice.lang) && /france|french|français/i.test(voice.name);
    }) || voices.find(function (voice) {
      return /^fr(-|_)/i.test(voice.lang);
    }) || voices[0] || null;
    return selectedVoice;
  }

  function splitText(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var sentences = clean.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [clean];
    var chunks = [];
    var current = "";
    sentences.forEach(function (sentence) {
      var part = sentence.trim();
      if (!part) return;
      if ((current + " " + part).trim().length <= maxChunkLength) {
        current = (current + " " + part).trim();
      } else {
        if (current) chunks.push(current);
        while (part.length > maxChunkLength) {
          var cut = part.lastIndexOf(" ", maxChunkLength);
          if (cut < 100) cut = maxChunkLength;
          chunks.push(part.slice(0, cut).trim());
          part = part.slice(cut).trim();
        }
        current = part;
      }
    });
    if (current) chunks.push(current);
    return chunks;
  }

  function normalizeTranscript(text) {
    var normalized = String(text || "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    normalized = normalized.replace(/^(euh+|heu+|hum+|ben)\s*[,;:.!-]?\s*/i, "");
    if (!normalized) return "";
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  function cleanSentenceLabel(text) {
    return String(text || "").replace(/[.!?…]+$/g, "").trim();
  }

  function stopSpeaking() {
    if (synth) synth.cancel();
    speaking = false;
    utteranceChunks = [];
    chunkIndex = 0;
  }

  function speakNext() {
    if (!speaking || !synth || chunkIndex >= utteranceChunks.length) {
      if (speaking) {
        speaking = false;
        setStatus(voiceConversation ? "Réponse terminée. Tu peux parler à nouveau à Raoul." : "Lecture terminée.");
      }
      return;
    }
    var utterance = new SpeechSynthesisUtterance(utteranceChunks[chunkIndex]);
    var voice = chooseVoice();
    utterance.lang = voice && voice.lang ? voice.lang : "fr-FR";
    utterance.rate = 1;
    utterance.pitch = 1;
    if (voice) utterance.voice = voice;
    utterance.onend = function () {
      chunkIndex += 1;
      window.setTimeout(speakNext, 30);
    };
    utterance.onerror = function () {
      speaking = false;
      setStatus("La lecture a été interrompue.");
    };
    synth.speak(utterance);
  }

  function speakText(text, label) {
    if (!synth) {
      setStatus("La lecture vocale n’est pas disponible dans ce navigateur.");
      return;
    }
    var chunks = splitText(text);
    if (!chunks.length) {
      setStatus("Aucun contenu vocal n’a été trouvé dans cette fiche.");
      return;
    }
    stopSpeaking();
    utteranceChunks = chunks;
    chunkIndex = 0;
    speaking = true;
    setStatus((label || "Lecture") + " en cours…");
    speakNext();
  }

  function cloneReadable(root) {
    if (!root) return "";
    var clone = root.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,button,input,textarea,select,option,.sp-voice-inline,.sr-only,[aria-hidden=\"true\"]").forEach(function (node) {
      node.remove();
    });
    var text = typeof clone.innerText === "string" ? clone.innerText : clone.textContent;
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function readElementAloud(element) {
    speakText(cloneReadable(element), "Lecture de la fiche");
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
        .map(function (paragraph) { return paragraph.textContent.replace(/\s+/g, " ").trim(); })
        .filter(Boolean);
      if (paragraphs.length) parts.push(headingText + ". " + paragraphs.join(" "));
    });
    speakText(parts.join(" "), "Lecture de la fiche");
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

  function startVoiceConversation() {
    if (!Recognition) {
      setStatus("La conversation orale nécessite un navigateur compatible avec la reconnaissance vocale.");
      return;
    }
    if (listening && recognition) {
      recognition.stop();
      return;
    }
    if (synth) synth.cancel();
    voiceConversation = true;
    recognition = new Recognition();
    recognition.lang = "fr-FR";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognition.onstart = function () {
      listening = true;
      setVoiceButton("■ Arrêter l’écoute", false);
      setStatus("Je t’écoute… parle naturellement à Raoul.");
    };
    recognition.onresult = function (event) {
      var transcript = "";
      for (var index = event.resultIndex || 0; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) {
          transcript += " " + event.results[index][0].transcript;
        }
      }
      transcript = normalizeTranscript(transcript);
      if (!transcript) {
        setStatus("Je n’ai pas compris. Appuie à nouveau et parle plus près du micro.");
        return;
      }
      setStatus("J’ai compris : « " + transcript + " »");
      if (window.SunuPermisRaoul && typeof window.SunuPermisRaoul.send === "function") {
        window.setTimeout(function () {
          setStatus("Raoul prépare sa réponse…");
          window.SunuPermisRaoul.send(transcript);
        }, 180);
      }
    };
    recognition.onerror = function (event) {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setStatus("Le microphone est bloqué. Autorise-le dans les réglages du navigateur puis réessaie.");
      } else if (event.error !== "aborted") {
        setStatus("Le microphone n’a pas pu être utilisé. Réessaie dans un instant.");
      }
    };
    recognition.onend = function () {
      listening = false;
      setVoiceButton("🎙 Parler à Raoul", false);
    };
    try {
      recognition.start();
    } catch (error) {
      listening = false;
      setVoiceButton("🎙 Parler à Raoul", false);
      setStatus("Le microphone est déjà sollicité. Réessaie dans un instant.");
    }
  }

  document.addEventListener("sp:sign-modal-opened", decoratePanel);
  window.addEventListener("sp:raoul-response", function (event) {
    var text = event.detail && event.detail.text;
    if (voiceConversation && text) speakText(text, "Réponse de Raoul");
  });

  function boot() {
    decoratePanel();
    setVoiceButton("🎙 Parler à Raoul", !Recognition);
    if (!Recognition) setStatus("La conversation orale nécessite un navigateur compatible avec la reconnaissance vocale.");
    if (synth && synth.addEventListener) {
      synth.addEventListener("voiceschanged", function () {
        selectedVoice = null;
        chooseVoice();
      });
    }
    chooseVoice();
  }

  window.SunuPermisVoice = {
    speak: speakText,
    stop: stopSpeaking,
    readPanel: function () { readPanelAloud(byId("signModalContent")); },
    listenToRaoul: startVoiceConversation,
    supported: Boolean(synth),
    speechRecognitionSupported: Boolean(Recognition),
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
