/* SunuPermis — en-tête et pied de page communs, injection DOM */
function spHeader(active) {
  function link(href, label, key) {
    return (
      '<a href="' +
      href +
      '" data-i18n="' +
      key +
      '"' +
      (href === active ? ' class="active"' : "") +
      ">" +
      label +
      "</a>"
    );
  }
  var groups = [
    {
      label: "Apprendre",
      key: "nav_group_apprendre",
      items: [
        ["permis.html", "Choisir mon permis", "nav_permis"],
        ["code-route.html", "Code de la route", "nav_code"],
        ["conduire.html", "Apprendre à conduire", "nav_conduire"],
        ["manoeuvres.html", "Manœuvres", "nav_manoeuvres"],
        ["videotheque.html", "Vidéos", "nav_videos"],
      ],
    },
    {
      label: "S'évaluer",
      key: "nav_group_evaluer",
      items: [
        ["quiz.html", "Quiz", "nav_quiz"],
        ["examen.html", "Examen blanc", "nav_examen"],
        ["progression.html", "Ma progression", "nav_progression"],
      ],
    },
    {
      label: "Ressources",
      key: "nav_group_ressources",
      items: [
        ["carte-senegal.html", "Carte du Sénégal", "nav_carte"],
        ["espace-auto-ecole.html", "Espace auto-école", "nav_espace_auto_ecole"],
        ["glossaire.html", "Glossaire", "nav_glossaire"],
        ["conseils-examen.html", "Conseils", "nav_conseils"],
        ["offres.html", "Offres auto-école", "nav_offres"],
      ],
    },
  ];
  var nav =
    link("index.html", "Accueil", "nav_accueil") +
    groups
      .map(function (g) {
        var isActive = g.items.some(function (it) {
          return it[0] === active;
        });
        var items = g.items
          .map(function (it) {
            return link(it[0], it[1], it[2]);
          })
          .join("");
        return (
          '<div class="nav-group">' +
          '<button type="button" class="nav-group-label' +
          (isActive ? " active" : "") +
          '" data-i18n="' +
          g.key +
          '" aria-expanded="false">' +
          g.label +
          ' <span class="chev" aria-hidden="true">▾</span></button>' +
          '<div class="nav-dropdown">' +
          items +
          "</div>" +
          "</div>"
        );
      })
      .join("");
  return (
    "" +
    '<a class="skip-link" href="#main-content" data-i18n="skip_main">Aller au contenu principal</a>' +
    '<header class="site-header">' +
    '<div class="container">' +
    '<a href="index.html" class="brand">' +
    '<svg width="30" height="30" viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="19" fill="#E0A639"/><path d="M12 24l4-10h8l4 10" stroke="#10332B" stroke-width="2.4" stroke-linejoin="round" fill="none"/><circle cx="15.5" cy="25.5" r="2.2" fill="#10332B"/><circle cx="24.5" cy="25.5" r="2.2" fill="#10332B"/></svg>' +
    "<span>SunuPermis<small>Code & conduite du Sénégal</small></span>" +
    "</a>" +
    '<nav class="main-nav" id="mainNav">' +
    nav +
    "</nav>" +
    '<div class="header-actions">' +
    '<button type="button" class="icon-btn" id="langToggle" aria-label="Changer de langue" title="Wolof" style="font-size:.72rem;font-weight:700;">WO</button>' +
    '<button type="button" class="icon-btn" id="themeToggle" aria-label="Changer de thème"></button>' +
    '<span class="sr-only" id="navStatus" aria-live="polite"></span>' +
    '<a href="compte.html" class="btn btn-light btn-sm" style="display:none" id="headerProfileBtn"><svg class="hdr-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg><span class="hdr-label">Mon compte</span></a>' +
    '<a href="profil.html" class="btn btn-primary btn-sm" id="headerLoginBtn"><svg class="hdr-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg><span class="hdr-label" data-i18n="btn_connexion">Se connecter</span></a>' +
    '<button type="button" class="btn btn-primary btn-sm pwa-install-trigger" id="pwaInstallBtn" hidden aria-haspopup="dialog">Installer</button>' +
    '<button class="nav-toggle" id="navToggle" aria-label="Ouvrir le menu" aria-controls="mainNav" aria-expanded="false"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>' +
    "</div>" +
    "</div>" +
    "</header>" +
    '<div class="nav-overlay" id="navOverlay" hidden></div>'
  );
}

function spFooter() {
  return (
    "" +
    '<footer class="site-footer">' +
    '<div class="container">' +
    '<div class="footer-grid">' +
    "<div>" +
    '<div class="brand" style="color:#fff;margin-bottom:12px;">' +
    '<svg width="26" height="26" viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="19" fill="#E0A639"/><path d="M12 24l4-10h8l4 10" stroke="#10332B" stroke-width="2.4" stroke-linejoin="round" fill="none"/><circle cx="15.5" cy="25.5" r="2.2" fill="#10332B"/><circle cx="24.5" cy="25.5" r="2.2" fill="#10332B"/></svg>' +
    "<span>SunuPermis</span>" +
    "</div>" +
    '<p style="max-width:34ch;" data-i18n="footer_tagline">Apprends le code. Maîtrise la conduite. Décroche ton permis — une préparation pensée pour les réalités sénégalaises de la route.</p>' +
    '<div class="footer-cta">' +
    '<p data-i18n="footer_start">Choisis une catégorie de permis et découvre les étapes de préparation.</p>' +
    '<a href="permis.html" class="btn btn-primary btn-sm" data-i18n="footer_choose">Choisir mon permis</a>' +
    "</div>" +
    "</div>" +
    '<div><h4 data-i18n="footer_learn">Apprendre</h4>' +
    '<a href="code-route.html" data-i18n="nav_code">Code de la route</a>' +
    '<a href="conduire.html" data-i18n="nav_conduire">Apprendre à conduire</a>' +
    '<a href="manoeuvres.html" data-i18n="nav_manoeuvres">Manœuvres</a>' +
    '<a href="videotheque.html" data-i18n="footer_videos">Vidéothèque</a>' +
    "</div>" +
    '<div><h4 data-i18n="footer_evaluate">S’évaluer</h4>' +
    '<a href="quiz.html" data-i18n="footer_quizzes">Quiz thématiques</a>' +
    '<a href="examen.html" data-i18n="nav_examen">Examen blanc</a>' +
    '<a href="progression.html" data-i18n="nav_progression">Ma progression</a>' +
    '<a href="conseils-examen.html" data-i18n="footer_advice">Conseils pour l’examen</a>' +
    "</div>" +
    '<div><h4 data-i18n="footer_resources">Ressources</h4>' +
    '<a href="glossaire.html" data-i18n="nav_glossaire">Glossaire</a>' +
    '<a href="carte-senegal.html" data-i18n="nav_carte">Carte du Sénégal</a>' +
    '<a href="espace-auto-ecole.html" data-i18n="nav_espace_auto_ecole">Espace auto-école</a>' +
    '<a href="offres.html" data-i18n="nav_offres">Offres auto-école</a>' +
    '<a href="admin.html" data-i18n="footer_admin">Espace administrateur</a>' +
    '<a href="permis.html" data-i18n="footer_choose">Choisir mon permis</a>' +
    "</div>" +
    "</div>" +
    '<div class="footer-bottom">' +
    '<span data-i18n="footer_disclaimer">© 2026 SunuPermis — plateforme indépendante, non affiliée à l’administration sénégalaise.</span>' +
    '<span data-i18n="footer_note">Les règles doivent être confirmées auprès de l’ANASER ou d’une auto-école agréée.</span>' +
    "</div>" +
    "</div>" +
    "</footer>" +
    '<button type="button" class="back-to-top" id="backToTop" aria-label="Retour en haut de page">↑</button>'
  );
}

function injectHeader(active) {
  var placeholder = document.getElementById("sp-header-placeholder");
  if (placeholder) {
    placeholder.outerHTML = spHeader(active);
    // L'en-tête vient d'être créé : on affiche « Mon compte » si une session existe.
    if (window.__SP_API && typeof window.__SP_API.applyHeader === "function") {
      window.__SP_API.applyHeader();
    }
    if (typeof spApplyLang === "function") spApplyLang();
  }
}

function injectFooter() {
  var placeholder = document.getElementById("sp-footer-placeholder");
  if (placeholder) {
    placeholder.outerHTML = spFooter();
  }
  if (typeof spApplyLang === "function") spApplyLang();
  // PWA : installation Android et instructions iPhone.
  if (!document.querySelector('script[src*="js/pwa-install.js"]')) {
    var pwaScript = document.createElement("script");
    pwaScript.src = "js/pwa-install.js?v=1";
    pwaScript.defer = true;
    document.body.appendChild(pwaScript);
  }

  // Add main.js after footer injection
  var script = document.createElement("script");
  script.src = "js/main.js";
  document.body.appendChild(script);

  // Raoul était auparavant ajouté manuellement sur presque toutes les pages.
  // Le charger ici garantit aussi sa présence dans l'espace administrateur et
  // permet au module vocal de partager exactement la même conversation.
  var chargerVocal = function () {
    if (document.querySelector('script[src*="js/voice-assistant.js"]')) return;
    var vocal = document.createElement("script");
    vocal.src = "js/voice-assistant.js?v=6";
    vocal.defer = true;
    document.body.appendChild(vocal);
  };
  if (!window.SunuPermisRaoulLoaded && !document.querySelector('script[src$="js/raoul-chat.js"]')) {
    var raoul = document.createElement("script");
    raoul.src = "js/raoul-chat.js?v=4";
    raoul.onload = chargerVocal;
    document.body.appendChild(raoul);
  } else {
    chargerVocal();
  }
}
