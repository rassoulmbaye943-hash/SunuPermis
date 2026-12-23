/* SunuPermis — client HTTP pour l’API backend (Node.js pur, sans dépendance).
 * Ce fichier rend le site utilisable même si le serveur est absent :
 *  - hors ligne     → les appels retournent { ok:false, offline:true } et le site
 *                     continue de fonctionner avec localStorage (comportement actuel) ;
 *  - en ligne       → les appels partent vers l’API et la progression est synchronisée.
 */
(function () {
  "use strict";

  var cfg = {
    online: true,
    base: "/",
    debug: false,
  };

  try {
    var savedBase = localStorage.getItem("sp_api_base");
    if (savedBase) cfg.base = savedBase;
  } catch (e) {
    /* stockage indisponible */
  }

  if (!cfg.base || cfg.base === "/") {
    // Détection : si le fichier est ouvert directement (file://), on cible le backend local.
    try {
      if (location && location.protocol === "file:") {
        cfg.base = "http://localhost:3000/";
        cfg.online = false; // on vérifie la disponibilité du serveur à distance
      }
    } catch (e) {
      /* environnement sans location */
    }
  }

  function log() {
    if (cfg.debug) console.log("[sp-api]", arguments);
  }

  function isOnline() {
    if (!navigator.onLine) return Promise.resolve(false);
    return new Promise(function (resolve) {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", cfg.base + "api/health", true);
      xhr.timeout = 600;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        resolve(xhr.status === 200);
      };
      xhr.onerror = function () {
        resolve(false);
      };
      xhr.ontimeout = function () {
        resolve(false);
      };
      xhr.send(null);
    });
  }

  var offlined = false;
  function setOffline(v) {
    offlined = v;
  }

  /* ------------------------- appels bruts ------------------------- */
  function req(method, url, body) {
    var opts = {
      method: method,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    };
    if (typeof sessionToken === "string" && sessionToken.length) {
      opts.headers["Authorization"] = "Bearer " + sessionToken;
    }
    if (body !== undefined && body !== null) opts.body = JSON.stringify(body);
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open(method, cfg.base + url, true);
      // Applique réellement les en-têtes (Content-Type JSON et Authorization) :
      // sans cela, XHR envoie le corps en text/plain et l'API ne le reconnaît pas.
      Object.keys(opts.headers).forEach(function (name) {
        xhr.setRequestHeader(name, opts.headers[name]);
      });
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status === 0) {
          // Serveur absent : passage en mode hors-ligne.
          if (!offlined) {
            setOffline(true);
            dispatch("offline", false);
          }
          return reject(new Error("hors-ligne"));
        }
        var data = null;
        try {
          data = JSON.parse(xhr.responseText || "null");
        } catch (e) {
          data = null;
        }
        if (xhr.status === 401 && data && data.erreur) {
          // Session expirée : nettoyage côté client.
          clearSession();
          dispatch("authchange", false);
        }
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300,
          status: xhr.status,
          data: data,
        });
      };
      xhr.onerror = function () {
        reject(new Error("réseau"));
      };
      xhr.ontimeout = function () {
        reject(new Error("temps dépassé"));
      };
      log(method, url, body);
      xhr.send(opts.body !== undefined ? opts.body : null);
    });
  }

  function apiGet(url) {
    return req("GET", url);
  }
  function apiPost(url, body) {
    return req("POST", url, body);
  }
  function apiPut(url, body) {
    return req("PUT", url, body);
  }
  function apiPatch(url, body) {
    return req("PATCH", url, body);
  }
  function apiDelete(url, body) {
    return req("DELETE", url, body);
  }

  /* ------------------------- Session ------------------------- */
  var sessionToken = null;
  var sessionUser = null;

  function loadSession() {
    try {
      sessionToken = localStorage.getItem("sp_session");
      sessionUser = localStorage.getItem("sp_user")
        ? JSON.parse(localStorage.getItem("sp_user"))
        : null;
    } catch (e) {
      sessionToken = null;
      sessionUser = null;
    }
  }
  function saveSession(token, user) {
    try {
      localStorage.setItem("sp_session", token);
      localStorage.setItem("sp_user", JSON.stringify(user));
    } catch (e) {
      /* stockage plein : on continue sans session */
    }
    sessionToken = token;
    sessionUser = user;
  }
  function clearSession() {
    try {
      localStorage.removeItem("sp_session");
      localStorage.removeItem("sp_user");
    } catch (e) {}
    sessionToken = null;
    sessionUser = null;
  }

  /* ------------------------- Auth ------------------------- */
  function login(email, password, channel) {
    return apiPost("api/users/login", {
      email: email,
      password: password,
      channel: channel === "sms" ? "sms" : "email",
    }).then(function (r) {
      if (!r.ok)
        return Promise.reject(
          r.data && r.data.erreur ? r.data.erreur : "Erreur de connexion.",
        );
      if (r.data.requiresOtp) return r.data;
      saveSession(r.data.token, r.data.user);
      dispatch("authchange", true);
      return r.data.user;
    });
  }

  function verifyLoginCode(challengeId, code) {
    return apiPost("api/users/login/verify", { challengeId: challengeId, code: code }).then(function (r) {
      if (!r.ok) return Promise.reject(r.data && r.data.erreur ? r.data.erreur : "Code invalide.");
      saveSession(r.data.token, r.data.user);
      dispatch("authchange", true);
      return r.data.user;
    });
  }

  function adminLogin(email, password) {
    return apiPost("api/admin/login", {
      email: email,
      password: password,
    }).then(function (r) {
      if (!r.ok)
        return Promise.reject(
          r.data && r.data.erreur
            ? r.data.erreur
            : "Erreur de connexion administrateur.",
        );
      saveSession(r.data.token, r.data.user);
      dispatch("authchange", true);
      return r.data.user;
    });
  }

  function register(name, email, password, objective, phone) {
    return apiPost("api/users/register", {
      name: name,
      email: email,
      password: password,
      objective: objective,
      phone: phone,
    }).then(function (r) {
      if (!r.ok)
        return Promise.reject(
          r.data && r.data.erreur
            ? r.data.erreur
            : "Erreur lors de la création du compte.",
        );
      saveSession(r.data.token, r.data.user);
      dispatch("authchange", true);
      return r.data.user;
    });
  }

  function logout() {
    return apiPost("api/users/logout", {})
      .catch(function () {
        /* on supprime quand même localement */
      })
      .then(function () {
        clearSession();
        dispatch("authchange", false);
        return true;
      });
  }

  function me() {
    return apiGet("api/me").then(function (r) {
      if (!r.ok) return null;
      saveSession(sessionToken, r.data.user);
      return r.data.user;
    });
  }

  /* ------------------------- Progression ------------------------- */
  function fetchProgress() {
    return apiGet("api/progress").then(function (r) {
      if (!r.ok) return null;
      return r.data.progress || {};
    });
  }

  function saveProgress(progress) {
    return apiPut("api/progress", { progress: progress }).then(function (r) {
      if (!r.ok)
        return Promise.reject(
          r.data && r.data.erreur
            ? r.data.erreur
            : "Synchronisation impossible.",
        );
      return r.data.progress;
    });
  }

  function resetProgress() {
    return apiDelete("api/progress").then(function (r) {
      if (!r.ok)
        return Promise.reject(
          r.data && r.data.erreur ? r.data.erreur : "Suppression impossible.",
        );
      return true;
    });
  }

  /* ------------------------- Profil ------------------------- */
  function updateProfile(name, objective, phone) {
    return apiPatch("api/me", { name: name, objective: objective, phone: phone }).then(
      function (r) {
        if (!r.ok)
          return Promise.reject(
            r.data && r.data.erreur
              ? r.data.erreur
              : "Impossible de mettre à jour le profil.",
          );
        saveSession(sessionToken, r.data.user);
        return r.data.user;
      },
    );
  }

  function changePassword(current, next) {
    return apiPost("api/me/password", {
      currentPassword: current,
      newPassword: next,
    }).then(function (r) {
      if (!r.ok)
        return Promise.reject(
          r.data && r.data.erreur
            ? r.data.erreur
            : "Impossible de changer le mot de passe.",
        );
      return r.data.message;
    });
  }

  function requestAccountDeletion(password) {
    return apiPost("api/me/delete/request", { password: password }).then(function (r) {
      if (!r.ok) return Promise.reject(r.data && r.data.erreur ? r.data.erreur : "Impossible d’envoyer le code.");
      return r.data;
    });
  }

  function confirmAccountDeletion(challengeId, code) {
    return apiPost("api/me/delete/confirm", { challengeId: challengeId, code: code }).then(function (r) {
      if (!r.ok) return Promise.reject(r.data && r.data.erreur ? r.data.erreur : "Code invalide.");
      clearSession();
      dispatch("authchange", false);
      return true;
    });
  }

  function createEnrollment(schoolId, details) {
    return apiPost("api/auto-ecoles/" + encodeURIComponent(schoolId) + "/enrollments", details).then(function (r) {
      if (!r.ok) return Promise.reject(new Error(r.data && r.data.erreur ? r.data.erreur : "Impossible d'enregistrer la demande."));
      return r.data;
    });
  }

  /* ------------------------- Admin ------------------------- */
  function adminStats() {
    return apiGet("api/admin/stats");
  }
  function adminUsers() {
    return apiGet("api/admin/users");
  }
  function adminQuestions(options) {
    var limit = options && Number(options.limit);
    return apiGet(
      "api/admin/questions" +
        (limit > 0 ? "?limit=" + encodeURIComponent(Math.min(limit, 200)) : ""),
    );
  }
  function adminAddQuestion(body) {
    return apiPost("api/admin/questions", body);
  }
  function adminDeleteQuestion(id) {
    return apiDelete("api/admin/questions/" + encodeURIComponent(id));
  }
  function adminMessages() {
    return apiGet("api/contact");
  }
  function adminAutoEcoles(status) {
    return apiGet("api/admin/auto-ecoles" + (status ? "?status=" + encodeURIComponent(status) : ""));
  }
  function adminUpdateAutoEcoleStatus(id, status, reviewNote) {
    return apiPatch("api/admin/auto-ecoles/" + encodeURIComponent(id) + "/status", {
      status: status,
      reviewNote: reviewNote || "",
    });
  }
  function adminAutoEcoleFile(id, kind) {
    if (!sessionToken) return Promise.reject(new Error("Session administrateur requise."));
    return fetch(cfg.base + "api/admin/auto-ecoles/" + encodeURIComponent(id) + "/" + encodeURIComponent(kind), {
      headers: { Authorization: "Bearer " + sessionToken },
      cache: "no-store",
    }).then(function (response) {
      if (!response.ok) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          throw new Error(data.erreur || "Impossible d’ouvrir ce justificatif.");
        });
      }
      return response.blob();
    });
  }

  /* ------------------------- Événements ------------------------- */
  var handlers = {};
  function dispatch(type, payload) {
    (handlers[type] || []).forEach(function (h) {
      h(payload);
    });
  }
  function on(type, fn) {
    if (!handlers[type]) handlers[type] = [];
    handlers[type].push(fn);
    return function () {
      handlers[type] = handlers[type].filter(function (f) {
        return f !== fn;
      });
    };
  }

  /* ------------------------- HTML ------------------------- */
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* Met à jour le bouton de l'en-tête : « Se connecter » ou « Mon compte ».
   * Défini au niveau global du module pour pouvoir être rappelé après
   * l'injection de l'en-tête et à chaque changement d'état de connexion. */
  function applyHeader() {
    var logged = !!sessionToken;
    var btn = document.getElementById("headerLoginBtn");
    var profileBtn = document.getElementById("headerProfileBtn");
    if (!btn || !profileBtn) return;
    if (logged && sessionUser) {
      btn.style.display = "none";
      profileBtn.style.display = "inline-flex";
      profileBtn.innerHTML =
        '<svg class="hdr-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>' +
        '<span class="hdr-label">Mon compte</span>';
      profileBtn.setAttribute(
        "aria-label",
        "Mon compte — " + (sessionUser.name || sessionUser.email),
      );
      profileBtn.setAttribute("title", sessionUser.name || sessionUser.email);
    } else {
      btn.style.display = "inline-flex";
      profileBtn.style.display = "none";
    }
  }

  // La session doit être lue dès le chargement du script : certains scripts de page
  // (ex. compte.js, progress-sync.js) appellent l'API avant l'événement DOMContentLoaded.
  // Sans cela, la requête part sans jeton Authorization et le serveur répond 401.
  loadSession();

  /* ------------------------- Boot ------------------------- */
  function boot() {
    loadSession();
    on("authchange", applyHeader);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", applyHeader);
    } else {
      applyHeader();
    }

    // Détection en temps réel de la disponibilité du backend.
    isOnline()
      .then(function (online) {
        cfg.online = online;
        if (!online && !offlined) setOffline(true);
        dispatch("onlinechange", online);
        log("backend disponible :", online);
      })
      .catch(function () {
        /* ignoré */
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.__SP_API = {
    cfg: cfg,
    isOnline: isOnline,
    online: function () {
      return cfg.online;
    },
    login: login,
    verifyLoginCode: verifyLoginCode,
    adminLogin: adminLogin,
    applyHeader: applyHeader,
    register: register,
    logout: logout,
    me: me,
    fetchProgress: fetchProgress,
    getContent: function (resource) {
      if (!/^(questions|panneaux|videos|examens)$/.test(resource)) {
        return Promise.reject(new Error("Ressource pédagogique inconnue."));
      }
      return apiGet("api/" + resource);
    },
    saveProgress: saveProgress,
    resetProgress: resetProgress,
    updateProfile: updateProfile,
    changePassword: changePassword,
    requestAccountDeletion: requestAccountDeletion,
    confirmAccountDeletion: confirmAccountDeletion,
    createEnrollment: createEnrollment,
    adminStats: adminStats,
    adminUsers: adminUsers,
    adminQuestions: adminQuestions,
    adminAddQuestion: adminAddQuestion,
    adminDeleteQuestion: adminDeleteQuestion,
    adminMessages: adminMessages,
    adminAutoEcoles: adminAutoEcoles,
    adminUpdateAutoEcoleStatus: adminUpdateAutoEcoleStatus,
    adminAutoEcoleFile: adminAutoEcoleFile,
    escapeHtml: escapeHtml,
    on: on,
    dispatch: dispatch,
  };
})();
