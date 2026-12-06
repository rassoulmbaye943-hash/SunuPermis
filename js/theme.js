/* Initialisation du thème avant le chargement des styles, partagée par toutes les pages. */
(function () {
  "use strict";

  var THEME_KEY = "sp_theme";
  var root = document.documentElement;
  var media = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  function preferenceEnregistree() {
    try {
      var valeur = window.localStorage.getItem(THEME_KEY);
      if (valeur === "" || valeur === "light") return "light";
      return valeur === "dark" ? "dark" : null;
    } catch (_error) {
      return null;
    }
  }

  function themeSysteme() {
    return media && media.matches ? "dark" : "light";
  }

  function themeActuel() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function notifier(theme, origine) {
    if (typeof window.dispatchEvent !== "function" || typeof window.CustomEvent !== "function") return;
    window.dispatchEvent(new window.CustomEvent("sp:themechange", {
      detail: { theme: theme, origine: origine }
    }));
  }

  function appliquer(theme, origine) {
    var sombre = theme === "dark";
    if (sombre) root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", sombre ? "#0E1512" : "#10332B");

    notifier(sombre ? "dark" : "light", origine);
  }

  function definirTheme(theme) {
    if (theme !== "light" && theme !== "dark") return themeActuel();
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (_error) {
      /* Le thème reste appliqué pour cette page si le stockage est indisponible. */
    }
    appliquer(theme, "utilisateur");
    return theme;
  }

  function basculerTheme() {
    return definirTheme(themeActuel() === "dark" ? "light" : "dark");
  }

  window.SunuPermisTheme = {
    getTheme: themeActuel,
    setTheme: definirTheme,
    toggle: basculerTheme
  };

  appliquer(preferenceEnregistree() || themeSysteme(), "initialisation");

  window.addEventListener("storage", function (event) {
    if (!event || event.key === THEME_KEY || event.key === null) {
      appliquer(preferenceEnregistree() || themeSysteme(), "synchronisation");
    }
  });

  if (media) {
    var suivreThemeSysteme = function () {
      if (!preferenceEnregistree()) appliquer(themeSysteme(), "systeme");
    };
    if (typeof media.addEventListener === "function") media.addEventListener("change", suivreThemeSysteme);
    else if (typeof media.addListener === "function") media.addListener(suivreThemeSysteme);
  }
})();
