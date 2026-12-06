/* SunuPermis — lecture vocale et conversation orale avec Raoul.
 * La synthèse vocale reste locale au navigateur. La conversation orale
 * réutilise l'API textuelle /api/raoul : aucune clé fournisseur n'est exposée.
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
  var voicesLoaded = false;
  var maxChunkLength = 360;

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[character];
    });
  }

  function createInterface() {
    if (byId("spVoiceAssistant")) return;
    var root = document.createElement("aside");
    root.id = "spVoiceAssistant";
    root.className = "sp-voice-assistant";
    root.innerHTML =
      '<button type="button" class="sp-voice-toggle" id="spVoiceToggle" aria-expanded="false" aria-controls="spVoicePanel" aria-label="Ouvrir les options de lecture vocale">' +
      '<span class="sp-voice-toggle-icon" aria-hidden="true">◖</span><span>Lecture vocale</span></button>' +
      '<div class="sp-voice-panel" id="spVoicePanel" role="dialog" aria-labelledby="spVoiceTitle" hidden>' +
      '<div class="sp-voice-panel-head"><div><strong id="spVoiceTitle">Accessibilité vocale</strong><span>Écoute les cours et parle avec Raoul</span></div>' +
      '<button type="button" class="sp-voice-close" id="spVoiceClose" aria-label="Fermer les options vocales">×</button></div>' +
      '<div class="sp-voice-panel-body">' +
      '<p class="sp-voice-intro">Lis les explications, les fiches de panneaux et les sections de la page à ton rythme.</p>' +
      '<div class="sp-voice-actions"><button type="button" class="sp-voice-action sp-voice-action-primary" id="spReadPage">▶ Lire cette page</button><button type="button" class="sp-voice-action" id="spStopReading" disabled>■ Arrêter</button></div>' +
      '<label class="sp-voice-rate" for="spVoiceRate">Vitesse <output id="spVoiceRateValue">1×</output><input id="spVoiceRate" type="range" min="0.7" max="1.3" step="0.1" value="1" /></label>' +
      '<div class="sp-voice-divider"></div>' +
      '<button type="button" class="sp-voice-talk" id="spTalkToRaoul">🎙 Parler avec Raoul</button>' +
      '<p class="sp-voice-status" id="spVoiceStatus" role="status" aria-live="polite">Prêt à lire les explications.</p>' +
      '<p class="sp-voice-support" id="spVoiceSupport"></p>' +
      '</div></div>';
    document.body.appendChild(root);

    var toggle = byId("spVoiceToggle");
    var panel = byId("spVoicePanel");
    var close = byId("spVoiceClose");
    var readPage = byId("spReadPage");
    var stop = byId("spStopReading");
    var talk = byId("spTalkToRaoul");
    var rate = byId("spVoiceRate");
    var rateValue = byId("spVoiceRateValue");

    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) close.focus();
    });
    close.addEventListener("click", function () {
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    });
    readPage.addEventListener("click", readPageAloud);
    stop.addEventListener("click", stopSpeaking);
    talk.addEventListener("click", startVoiceConversation);
    rate.addEventListener("input", function () {
      rateValue.value = Number(rate.value).toFixed(1).replace(".0", "") + "×";
      if (speaking) {
        var current = utteranceChunks.slice(chunkIndex).join(" ");
        stopSpeaking();
        speakText(current, "Reprise de la lecture");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    if (!synth) {
      readPage.disabled = true;
      stop.disabled = true;
      setStatus("La lecture vocale n’est pas disponible dans ce navigateur.");
    }
    if (!Recognition) {
      talk.disabled = true;
      byId("spVoiceSupport").textContent = "La conversation orale nécessite un navigateur compatible avec la reconnaissance vocale.";
    } else {
      byId("spVoiceSupport").textContent = "Ton navigateur demandera l’autorisation du microphone au premier usage.";
    }
  }

  function setStatus(message) {
    var status = byId("spVoiceStatus");
    if (status) status.textContent = message;
  }

  function setReadingState(active) {
    var readPage = byId("spReadPage");
    var stop = byId("spStopReading");
    if (readPage) {
      readPage.disabled = !synth;
      readPage.textContent = active ? "↻ Recommencer la page" : "▶ Lire cette page";
    }
    if (stop) stop.disabled = !active;
    var toggle = byId("spVoiceToggle");
    if (toggle) toggle.classList.toggle("is-speaking", active);
  }

  function chooseVoice() {
    if (!synth || selectedVoice) return selectedVoice;
    var voices = synth.getVoices ? synth.getVoices() : [];
    selectedVoice = voices.find(function (voice) {
      return /^fr(-|_)/i.test(voice.lang) && /france|french|français/i.test(voice.name);
    }) || voices.find(function (voice) {
      return /^fr(-|_)/i.test(voice.lang);
    }) || voices[0] || null;
    voicesLoaded = true;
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

  function speakText(text, label) {
    if (!synth) return;
    var chunks = splitText(text);
    if (!chunks.length) {
      setStatus("Aucun texte lisible n’a été trouvé dans cette zone.");
      return;
    }
    stopSpeaking();
    utteranceChunks = chunks;
    chunkIndex = 0;
    speaking = true;
    setReadingState(true);
    setStatus((label || "Lecture") + " en cours…");
    speakNext();
  }

  function speakNext() {
    if (!speaking || !synth || chunkIndex >= utteranceChunks.length) {
      if (speaking) {
        speaking = false;
        setReadingState(false);
        setStatus("Lecture terminée.");
        if (voiceConversation) setStatus("Réponse terminée. Tu peux parler à nouveau à Raoul.");
      }
      return;
    }
    var rate = byId("spVoiceRate");
    var utterance = new SpeechSynthesisUtterance(utteranceChunks[chunkIndex]);
    var voice = chooseVoice();
    utterance.lang = voice && voice.lang ? voice.lang : "fr-FR";
    utterance.rate = rate ? Number(rate.value) : 1;
    utterance.pitch = 1;
    if (voice) utterance.voice = voice;
    utterance.onend = function () {
      chunkIndex += 1;
      window.setTimeout(speakNext, 30);
    };
    utterance.onerror = function () {
      speaking = false;
      setReadingState(false);
      setStatus("La lecture a été interrompue.");
    };
    synth.speak(utterance);
  }

  function stopSpeaking() {
    if (synth) synth.cancel();
    speaking = false;
    utteranceChunks = [];
    chunkIndex = 0;
    setReadingState(false);
  }

  function cloneReadable(root) {
    if (!root) return "";
    var clone = root.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,button,input,textarea,select,option,nav,.site-header,.site-footer,#spVoiceAssistant,#raoulWidget,.sp-voice-inline,.sr-only,[aria-hidden=\"true\"]").forEach(function (node) {
      node.remove();
    });
    var text = typeof clone.innerText === "string" ? clone.innerText : clone.textContent;
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function readPageAloud() {
    var main = document.getElementById("main-content") || document.querySelector("main");
    speakText(cloneReadable(main), "Lecture de la page");
  }

  function readElementAloud(element) {
    speakText(cloneReadable(element), "Lecture de l’explication");
  }

  function decorateReadableBlocks() {
    var selectors = [
      "main .hero",
      "main .section-head",
      "main .sign-learning-tip",
      "main .card",
      "main .faq-item",
      "main .source-note",
      "#signModalContent",
    ];
    document.querySelectorAll(selectors.join(",")).forEach(function (target) {
      if (!target) return;
      var isSignModal = target.id === "signModalContent";
      if (target.getAttribute("data-voice-decorated") === "true" && (!isSignModal || target.querySelector(".sp-voice-inline"))) return;
      if (target.closest("#spVoiceAssistant") || target.closest("#raoulWidget")) return;
      target.setAttribute("data-voice-decorated", "true");
      target.classList.add("sp-voice-readable");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "sp-voice-inline";
      button.setAttribute("aria-label", "Lire cette explication à haute voix");
      button.innerHTML = '<span aria-hidden="true">◖</span> Écouter';
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        readElementAloud(target);
      });
      if (isSignModal && target.firstElementChild) {
        target.insertBefore(button, target.firstElementChild.nextElementSibling || target.firstElementChild);
      } else {
        target.appendChild(button);
      }
    });
  }

  document.addEventListener("sp:sign-modal-opened", decorateReadableBlocks);

  function startVoiceConversation() {
    if (!Recognition) return;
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
    recognition.maxAlternatives = 1;
    recognition.onstart = function () {
      listening = true;
      var talk = byId("spTalkToRaoul");
      if (talk) talk.textContent = "■ Arrêter l’écoute";
      setStatus("Je t’écoute… parle naturellement à Raoul.");
    };
    recognition.onresult = function (event) {
      var transcript = event.results && event.results[0] && event.results[0][0]
        ? event.results[0][0].transcript.trim()
        : "";
      if (!transcript) {
        setStatus("Je n’ai pas compris. Appuie à nouveau et parle plus près du micro.");
        return;
      }
      setStatus("Raoul prépare sa réponse…");
      if (window.SunuPermisRaoul && typeof window.SunuPermisRaoul.open === "function") {
        window.SunuPermisRaoul.open();
      }
      if (window.SunuPermisRaoul && typeof window.SunuPermisRaoul.send === "function") {
        window.SunuPermisRaoul.send(transcript);
      } else {
        window.dispatchEvent(new CustomEvent("sp:voice-message", { detail: { text: transcript } }));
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
      var talk = byId("spTalkToRaoul");
      if (talk) talk.textContent = "🎙 Parler avec Raoul";
    };
    try {
      recognition.start();
    } catch (error) {
      listening = false;
      setStatus("Le microphone est déjà sollicité. Réessaie dans un instant.");
    }
  }

  window.addEventListener("sp:raoul-response", function (event) {
    var text = event.detail && event.detail.text;
    if (voiceConversation && text) speakText(text, "Réponse de Raoul");
  });

  function boot() {
    createInterface();
    decorateReadableBlocks();
    if (synth && synth.addEventListener) {
      synth.addEventListener("voiceschanged", function () {
        selectedVoice = null;
        chooseVoice();
      });
    }
    chooseVoice();
    if ("MutationObserver" in window && document.body) {
      var observer = new MutationObserver(function () {
        decorateReadableBlocks();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  window.SunuPermisVoice = {
    speak: speakText,
    stop: stopSpeaking,
    readPage: readPageAloud,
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
