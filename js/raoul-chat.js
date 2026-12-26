/* SunuPermis — Raoul, assistant flottant (chat).
 * Discuter avec Raoul : ouvre un panneau de discussion.
 * L'historique est conservé dans localStorage.
 * Les appels vers l'IA passent uniquement par le backend (/api/raoul),
 * qui garde la clé NVIDIA_API_KEY hors du frontend.
 */
(function () {
  'use strict';

  if (window.SunuPermisRaoulLoaded) return;
  window.SunuPermisRaoulLoaded = true;

  const API_URL = '/api/raoul';
  const STORAGE_KEY = 'sp_raoul_chat_v1';
  const MAX_HISTORY = 30;

  const suggestions = [
    "C'est quoi SunuPermis ?",
    'Que signifie un panneau de danger ?',
    'Comment m’inscrire auprès d’une auto-école ?',
    'Aide-moi à résoudre une question de maths.'
  ];


  /* ---------- HTML ---------- */
  var wrap = document.createElement('div');
  wrap.id = 'raoulWidget';
  wrap.innerHTML =
    '<button type="button" class="raoul-toggle" id="raoulToggle" aria-label="Discuter avec Raoul, l\'assistant SunuPermis" aria-controls="raoulPanel" aria-haspopup="dialog" aria-expanded="false">' +
    '<span class="raoul-toggle-label">Discuter avec Raoul</span>' +
    '<svg class="raoul-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/><polyline points="18,14 6,14 6,6"/></svg>' +
    '</button>' +
    '<div class="raoul-panel" id="raoulPanel" role="dialog" aria-labelledby="raoulTitle" hidden>' +
    '<div class="raoul-header">' +
    '<span class="raoul-avatar" aria-hidden="true">R</span>' +
    '<div><div class="raoul-title" id="raoulTitle">Raoul</div><div class="raoul-sub">Code, conduite et questions générales</div></div>' +
    '<button type="button" class="raoul-close" id="raoulClose" aria-label="Fermer la discussion">✕</button>' +
    '</div>' +
    '<div class="raoul-messages" id="raoulMessages" role="log" aria-live="polite" aria-relevant="additions"></div>' +
    '<div class="raoul-typing" id="raoulTyping" hidden><span></span><span></span><span></span><span class="raoul-typing-label">Raoul \u00e9crit\u2026</span></div>' +
    '<div class="raoul-composer">' +
    '<input id="raoulInput" type="text" maxlength="4000" autocomplete="off" placeholder="Pose ta question \u00e0 Raoul\u2026" aria-label="Message pour Raoul" />' +
    '<button type="button" class="raoul-voice raoul-voice-conversation" id="raoulVoiceConversation" aria-label="Démarrer une conversation vocale avec Raoul" title="Conversation vocale" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 10v4M6 6v12M10 3v18M14 7v10M18 10v4M22 8v8"/></svg></button><button type="button" class="raoul-voice raoul-voice-dictation" id="raoulVoiceTalk" aria-label="Dicter un message" title="Dicter un message" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg></button>' +
    '<span class="raoul-voice-status sr-only" id="raoulVoiceStatus" role="status" aria-live="polite"></span>' +
    '<button type="button" class="raoul-send" id="raoulSend">Envoyer</button>' +
    '</div>' +
    '<section class="raoul-voice-experience" id="raoulVoiceExperience" hidden aria-label="Conversation vocale avec Raoul">' +
    '<div class="raoul-voice-top"><span class="raoul-voice-live"><i></i> MODE VOCAL</span><button type="button" id="raoulVoiceEnd" class="raoul-voice-end" aria-label="Terminer la conversation">✕</button></div>' +
    '<div class="raoul-voice-orb" aria-hidden="true"><span></span><span></span><span></span><b>R</b></div>' +
    '<h3>Raoul</h3><p id="raoulVoiceModeStatus" aria-live="polite">Je t’écoute…</p>' +
    '<button type="button" id="raoulVoiceMic" class="raoul-voice-main" aria-label="Parler"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg></button>' +
    '<small>Appuie sur le microphone pour arrêter et envoyer ton message.</small>' +
    '</section>' +
    '</div>';
  document.body.appendChild(wrap);



  /* ---------- Logique ---------- */
  var el = function (id) { return document.getElementById(id); };
  var toggle = el('raoulToggle');
  var panel = el('raoulPanel');
  var boutonFermer = el('raoulClose');
  var zoneMessages = el('raoulMessages');
  var indicateur = el('raoulTyping');
  var champ = el('raoulInput');
  var boutonEnvoyer = el('raoulSend');
  var boutonVocal = el('raoulVoiceTalk');

  var historique = chargerHistorique();
  var ouvert = false;
  var requeteEnCours = false;

  function chargerHistorique() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var donnees = JSON.parse(raw);
        if (!Array.isArray(donnees)) return [];
        return donnees.filter(function (element) {
          return element &&
            (element.role === 'user' || element.role === 'raoul') &&
            typeof element.text === 'string';
        }).slice(-MAX_HISTORY);
      }
    } catch (e) { /* stockage indisponible */ }
    return [];
  }
  function sauverHistorique() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(historique.slice(-MAX_HISTORY)));
    } catch (e) { /* stockage plein */ }
  }

  function defiler() {
    zoneMessages.scrollTop = zoneMessages.scrollHeight;
  }

  function ajouterTexteInline(parent, texte) {
    var marqueur = /(\*\*|__)(.+?)\1|`([^`]+)`|(\*|_)(.+?)\4/g;
    var position = 0;
    var resultat;
    while ((resultat = marqueur.exec(texte))) {
      if (resultat.index > position) {
        parent.appendChild(document.createTextNode(texte.slice(position, resultat.index)));
      }
      var element = document.createElement(resultat[1] ? 'strong' : resultat[3] ? 'code' : 'em');
      element.textContent = resultat[2] || resultat[3] || resultat[5];
      parent.appendChild(element);
      position = marqueur.lastIndex;
    }
    if (position < texte.length) {
      parent.appendChild(document.createTextNode(texte.slice(position)));
    }
  }

  function ajouterTexteStructure(parent, texte) {
    var lignes = String(texte || '').replace(/\r\n?/g, '\n').split('\n');
    var paragraphe = [];
    var liste = null;
    var typeListe = '';

    function viderParagraphe() {
      if (!paragraphe.length) return;
      var p = document.createElement('p');
      ajouterTexteInline(p, paragraphe.join(' '));
      parent.appendChild(p);
      paragraphe = [];
    }
    function fermerListe() { liste = null; typeListe = ''; }
    function ajouterElementListe(type, contenu) {
      viderParagraphe();
      if (!liste || typeListe !== type) {
        liste = document.createElement(type);
        typeListe = type;
        parent.appendChild(liste);
      }
      var item = document.createElement('li');
      ajouterTexteInline(item, contenu.trim());
      liste.appendChild(item);
    }
    function estSeparateurTableau(ligne) {
      return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(ligne);
    }
    function cellulesTableau(ligne) {
      var propre = ligne.trim().replace(/^\|/, '').replace(/\|$/, '');
      return propre.split('|').map(function (cellule) { return cellule.trim(); });
    }
    function ajouterTableau(index) {
      viderParagraphe();
      fermerListe();
      var entetes = cellulesTableau(lignes[index]);
      var tableau = document.createElement('table');
      tableau.className = 'raoul-table';
      var thead = document.createElement('thead');
      var trHead = document.createElement('tr');
      entetes.forEach(function (cellule) {
        var th = document.createElement('th');
        ajouterTexteInline(th, cellule);
        trHead.appendChild(th);
      });
      thead.appendChild(trHead);
      tableau.appendChild(thead);
      var tbody = document.createElement('tbody');
      var j = index + 2;
      while (j < lignes.length && lignes[j].trim() && lignes[j].indexOf('|') !== -1) {
        var tr = document.createElement('tr');
        cellulesTableau(lignes[j]).forEach(function (cellule, col) {
          var td = document.createElement('td');
          ajouterTexteInline(td, cellule);
          tr.appendChild(td);
        });
        while (tr.children.length < entetes.length) tr.appendChild(document.createElement('td'));
        tbody.appendChild(tr);
        j += 1;
      }
      tableau.appendChild(tbody);
      var conteneur = document.createElement('div');
      conteneur.className = 'raoul-table-wrap';
      conteneur.setAttribute('role', 'region');
      conteneur.setAttribute('aria-label', 'Tableau, défilement horizontal possible');
      conteneur.tabIndex = 0;
      conteneur.appendChild(tableau);
      parent.appendChild(conteneur);
      return j - 1;
    }

    for (var i = 0; i < lignes.length; i += 1) {
      var ligne = lignes[i];
      if (!ligne.trim()) {
        viderParagraphe();
        // Certains modèles ajoutent une ligne vide entre les éléments d'une
        // liste. Garder le même <ol> évite que chaque élément reparte à 1.
        var prochain = i + 1;
        while (prochain < lignes.length && !lignes[prochain].trim()) prochain += 1;
        var prochaineLigne = lignes[prochain] || '';
        var memeListe = typeListe === 'ol'
          ? /^\\s*\\d+[.)]\\s+/.test(prochaineLigne)
          : typeListe === 'ul'
            ? /^\\s*[-*+]\\s+/.test(prochaineLigne)
            : false;
        if (!memeListe) fermerListe();
        continue;
      }

      if (/^\s*```/.test(ligne)) {
        viderParagraphe(); fermerListe();
        var langage = ligne.replace(/^\s*```/, '').trim();
        var code = [];
        i += 1;
        while (i < lignes.length && !/^\s*```\s*$/.test(lignes[i])) {
          code.push(lignes[i]);
          i += 1;
        }
        var pre = document.createElement('pre');
        pre.className = 'raoul-code-block';
        if (langage) pre.setAttribute('data-language', langage);
        var codeElement = document.createElement('code');
        codeElement.textContent = code.join('\n');
        pre.appendChild(codeElement);
        parent.appendChild(pre);
        continue;
      }

      if (i + 1 < lignes.length && ligne.indexOf('|') !== -1 && estSeparateurTableau(lignes[i + 1])) {
        i = ajouterTableau(i);
        continue;
      }

      var titre = ligne.match(/^\s{0,3}#{1,3}\s+(.+?)\s*#*\s*$/);
      if (titre) {
        viderParagraphe(); fermerListe();
        var h = document.createElement('h4');
        ajouterTexteInline(h, titre[1]);
        parent.appendChild(h);
        continue;
      }
      var puce = ligne.match(/^\s*[-*+]\s+(.+)$/);
      if (puce) { ajouterElementListe('ul', puce[1]); continue; }
      var numerote = ligne.match(/^\s*\d+[.)]\s+(.+)$/);
      if (numerote) { ajouterElementListe('ol', numerote[1]); continue; }
      var citation = ligne.match(/^\s*>\s?(.*)$/);
      if (citation) {
        viderParagraphe(); fermerListe();
        var blockquote = document.createElement('blockquote');
        ajouterTexteInline(blockquote, citation[1]);
        parent.appendChild(blockquote);
        continue;
      }
      if (/^\s*(---+|___+|\*\*\*+)\s*$/.test(ligne)) {
        viderParagraphe(); fermerListe();
        parent.appendChild(document.createElement('hr'));
        continue;
      }
      fermerListe();
      paragraphe.push(ligne.trim());
    }
    viderParagraphe();
  }

  function ajouterMessage(role, texte, memoriser) {
    var div = document.createElement('div');
    div.className = 'raoul-msg raoul-msg-' + role;
    if (role === 'raoul') {
      ajouterTexteStructure(div, texte);
    } else {
      var p = document.createElement('p');
      p.textContent = texte;
      div.appendChild(p);
    }
    zoneMessages.appendChild(div);
    if (memoriser !== false) {
      historique.push({ role: role, text: texte });
      sauverHistorique();
    }
    defiler();
  }

  function afficherHistorique() {
    zoneMessages.innerHTML = '';
    if (historique.length === 0) {
      ajouterMessage('raoul', 'Je peux t’aider sur SunuPermis, la conduite et des questions générales. Pour une information officielle ou récente, je te préciserai si je ne peux pas la confirmer.', false);
      var grille = document.createElement('div');
      grille.className = 'raoul-suggestions';
      suggestions.forEach(function (s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'raoul-suggestion';
        b.textContent = s;
        b.addEventListener('click', function () { envoyerUtilisateur(s); });
        grille.appendChild(b);
      });
      zoneMessages.appendChild(grille);
    } else {
      historique.forEach(function (h) { ajouterMessage(h.role, h.text, false); });
    }
  }

  function ouvrir() {
    panel.hidden = false;
    ouvert = true;
    wrap.classList.add('raoul-is-open');
    toggle.setAttribute('aria-expanded', 'true');
    afficherHistorique();
    champ.focus();
  }
  function fermer() {
    panel.hidden = true;
    ouvert = false;
    wrap.classList.remove('raoul-is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  }

  toggle.addEventListener('click', function () { ouvert ? fermer() : ouvrir(); });
  boutonFermer.addEventListener('click', fermer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ouvert) fermer();
  });

  async function envoyerUtilisateur(texte, options) {
    if (requeteEnCours || !texte || !texte.trim()) return;
    var message = texte.trim();
    // Le message courant est ajouté à l'UI avant le fetch. On garde un instantané
    // antérieur pour ne pas l'envoyer une seconde fois comme historique.
    var historiquePrecedent = historique.slice(-MAX_HISTORY);
    requeteEnCours = true;
    boutonEnvoyer.disabled = true;
    champ.disabled = true;
    zoneMessages.setAttribute('aria-busy', 'true');
    ajouterMessage('user', message);
    champ.value = '';
    indicateur.hidden = false;
    defiler();
    try {
      var reponse = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: message,
          historique: historiquePrecedent,
          mode: options && options.mode === 'voice' ? 'voice' : 'text',
          langue: options && (options.langue === 'wo' || options.langue === 'fr') ? options.langue : undefined
        })
      });
      var donnees = await reponse.json();
      var texteReponse = donnees.reponse || donnees.erreur || "Je n'ai pas pu répondre. Réessaie.";
      ajouterMessage('raoul', texteReponse);
      window.dispatchEvent(new CustomEvent('sp:raoul-response', {
        detail: { text: texteReponse, langue: donnees.langue || 'fr' }
      }));
    } catch (e) {
      var messageErreur = "Raoul est momentanément indisponible. Vérifie ta connexion ou réessaie dans un instant.";
      ajouterMessage('raoul', messageErreur);
      window.dispatchEvent(new CustomEvent('sp:raoul-response', {
        detail: { text: messageErreur, langue: 'fr' }
      }));
    } finally {
      requeteEnCours = false;
      boutonEnvoyer.disabled = false;
      champ.disabled = false;
      zoneMessages.removeAttribute('aria-busy');
      indicateur.hidden = true;
      defiler();
      if (ouvert) champ.focus();
    }
  }

  boutonEnvoyer.addEventListener('click', function () { envoyerUtilisateur(champ.value); });
  var boutonConversationVocale = el('raoulVoiceConversation');
  if (boutonConversationVocale) {
    boutonConversationVocale.addEventListener('click', function () {
      if (window.SunuPermisVoice && typeof window.SunuPermisVoice.listenToRaoul === 'function') {
        window.SunuPermisVoice.listenToRaoul();
      }
    });
  }
  boutonVocal.addEventListener('click', function () {
    if (window.SunuPermisVoice && typeof window.SunuPermisVoice.dictateToRaoul === 'function') {
      window.SunuPermisVoice.dictateToRaoul();
    } else {
      var statutVocal = el('raoulVoiceStatus');
      if (statutVocal) statutVocal.textContent = 'La dictée vocale se charge. Réessaie dans un instant.';
    }
  });
  champ.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      envoyerUtilisateur(champ.value);
    }
  });

  // Pont minimal avec le lecteur vocal : le widget conserve son propre
  // historique et son rendu, tandis que la voix lui délègue les messages.
  window.SunuPermisRaoul = {
    open: ouvrir,
    close: fermer,
    send: envoyerUtilisateur
  };

  afficherHistorique();
})();
