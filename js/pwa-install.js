/* SunuPermis — installation PWA sur iPhone et Android. */
(function () {
  "use strict";

  if (window.__SP_PWA_INSTALL_READY) return;
  window.__SP_PWA_INSTALL_READY = true;

  var button = document.getElementById("pwaInstallBtn");
  if (!button) return;

  var deferredPrompt = null;
  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if (isStandalone) {
    button.hidden = true;
    return;
  }

  function showButton() {
    button.hidden = false;
  }

  function createDialog() {
    var dialog = document.createElement("dialog");
    dialog.className = "pwa-install-dialog";
    dialog.setAttribute("aria-labelledby", "pwaInstallTitle");

    var title = isIOS ? "Installer sur iPhone ou iPad" : "Installer SunuPermis";
    var instructions = isIOS
      ? '<p>Ajoute SunuPermis à ton écran d’accueil depuis <strong>Safari</strong> :</p>' +
        '<ol><li>Ouvre <strong>Safari</strong> et visite sunupermis.vercel.app.</li>' +
        '<li>Appuie sur le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut).</li>' +
        '<li>Fais défiler les options puis choisis <strong>Sur l’écran d’accueil</strong>.</li>' +
        '<li>Vérifie le nom SunuPermis, puis appuie sur <strong>Ajouter</strong>.</li></ol>' +
        '<p>Si cette option n’apparaît pas, vérifie que tu utilises Safari.</p>'
      : '<p>Tu peux utiliser SunuPermis comme une application, avec son icône sur ton écran d’accueil.</p>' +
        '<ol><li>Dans Chrome, ouvre le menu <strong>⋮</strong>.</li>' +
        '<li>Choisis <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>' +
        '<li>Confirme avec <strong>Installer</strong> ou <strong>Ajouter</strong>.</li></ol>' +
        '<p>Sur certains navigateurs Android, l’option d’installation peut se trouver dans le menu du navigateur.</p>';

    dialog.innerHTML =
      '<div class="pwa-install-dialog__head">' +
        '<img src="/assets/icon-192.svg" alt="" width="48" height="48">' +
        '<h2 id="pwaInstallTitle">' + title + '</h2>' +
      '</div>' +
      '<div class="pwa-install-dialog__body">' + instructions + '</div>' +
      '<div class="pwa-install-dialog__actions">' +
        '<button type="button" class="btn btn-primary" data-pwa-close>J’ai compris</button>' +
      '</div>';

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog || event.target.closest("[data-pwa-close]")) {
        dialog.close();
      }
    });
    dialog.addEventListener("close", function () {
      dialog.remove();
      button.focus();
    });
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    showButton();
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    button.hidden = true;
  });

  if (isIOS || isAndroid) showButton();

  button.addEventListener("click", async function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch (error) {
        console.warn("[SunuPermis] Résultat de l’installation indisponible.", error);
      }
      deferredPrompt = null;
      return;
    }
    createDialog();
  });
})();
