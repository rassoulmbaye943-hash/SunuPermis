/* SunuPermis — page « Mon compte » (compte.html).
   Affiche les informations du compte connecté. Sans session, renvoie vers la page de connexion. */
(function () {
  "use strict";

  var api = window.__SP_API;
  var el = function (id) {
    return document.getElementById(id);
  };

  function hasSession() {
    try {
      return !!localStorage.getItem("sp_session");
    } catch (e) {
      return false;
    }
  }
  function cachedUser() {
    try {
      return JSON.parse(localStorage.getItem("sp_user") || "null");
    } catch (e) {
      return null;
    }
  }

  // Pas connecté : retour à la page de connexion.
  if (!api || !hasSession()) {
    location.replace("profil.html");
    return;
  }

  var BADGE_LABELS = {
    "premiers-pas": "🎯 Premiers pas",
    assidu: "📈 Assidu(e)",
    "pret-pour-lexamen": "🏆 Prêt·e pour l’examen",
    "serie-3-jours": "🔥 Série de 3 jours",
  };

  function showMsg(node, text, kind) {
    if (!node) return;
    node.textContent = text;
    node.className = "form-msg " + (kind || "info") + " show";
  }
  function hideMsg(node) {
    if (node) node.className = "form-msg";
  }
  function setLoading(btn, on) {
    if (!btn) return;
    btn.disabled = on;
    btn.classList.toggle("loading", on);
  }
  function initials(name) {
    var parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "?";
    var first = parts[0].charAt(0);
    var last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (first + last).toUpperCase();
  }
  function formatDate(value) {
    var d = new Date(value);
    return isNaN(d.getTime())
      ? "—"
      : d.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
  }
  function shortDate(value) {
    var d = new Date(value);
    return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fr-FR");
  }
  function text(id, value) {
    var n = el(id);
    if (n) n.textContent = value;
  }

  // Saisie du code de confirmation : chiffres uniquement.
  var deleteOtpInput = el("delOtpCode");
  if (deleteOtpInput) {
    deleteOtpInput.addEventListener("input", function () {
      deleteOtpInput.value = deleteOtpInput.value.replace(/[^0-9]/g, "").slice(0, 6);
      deleteOtpInput.classList.toggle("is-complete", deleteOtpInput.value.length === 6);
    });
  }

  // --- Identité ---
  function renderProfile(user) {
    if (!user) return;
    var label = user.name || user.email || "Mon compte";
    text("avatar", initials(user.name || user.email));
    text("profileName", label);
    text("profileEmail", user.email || "");
    text("profileRole", user.role === "admin" ? "Administrateur" : "Apprenant");
    text("statObjective", user.objective || "—");
    text("statSince", formatDate(user.createdAt));

    var name = el("editName");
    if (name && document.activeElement !== name) name.value = user.name || "";
    var mail = el("editEmail");
    if (mail) mail.value = user.email || "";
    var phone = el("editPhone");
    if (phone && document.activeElement !== phone) phone.value = user.phone || "";
    var obj = el("editObjective");
    if (obj && user.objective) {
      var known = Array.prototype.some.call(obj.options, function (o) {
        return o.value === user.objective;
      });
      if (!known) {
        var opt = document.createElement("option");
        opt.textContent = user.objective;
        obj.appendChild(opt);
      }
      obj.value = user.objective;
    }
    var admin = el("adminLink");
    if (admin) admin.hidden = user.role !== "admin";
    document.title = label + " — Mon compte — SunuPermis";
  }

  // --- Progression ---
  function renderProgress() {
    var s = (window.SPProgress && SPProgress.load()) || {};
    var quiz = s.quizScores || [],
      exams = s.examResults || [],
      badges = s.badges || [],
      streak = s.streakDays || [];
    text("statQuiz", String(quiz.length));
    text("statExams", String(exams.length));
    text("statStreak", String(streak.length));
    text("statBadges", String(badges.length));

    var row = el("badgeRow");
    if (row) {
      row.textContent = "";
      if (!badges.length) {
        var none = document.createElement("span");
        none.className = "badge";
        none.textContent = "Aucun badge pour le moment — termine un quiz !";
        row.appendChild(none);
      } else {
        badges.forEach(function (b) {
          var chip = document.createElement("span");
          chip.className = "badge badge-verified";
          chip.textContent = BADGE_LABELS[b] || b;
          row.appendChild(chip);
        });
      }
    }

    var body = el("historyBody");
    if (body) {
      body.textContent = "";
      var rows = [];
      exams.slice(-8).forEach(function (r) {
        rows.push({
          type: "Examen",
          score: r.score + " / " + r.total,
          date: r.date,
        });
      });
      quiz.slice(-8).forEach(function (q) {
        rows.push({
          type: "Quiz",
          score: q.score + " / " + q.total,
          date: q.date,
        });
      });
      rows.sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
      });
      if (!rows.length) {
        var tr = document.createElement("tr"),
          td = document.createElement("td");
        td.colSpan = 3;
        td.className = "center";
        td.style.color = "var(--text-soft)";
        td.textContent = "Aucun résultat pour le moment.";
        tr.appendChild(td);
        body.appendChild(tr);
      } else {
        rows.forEach(function (r) {
          var tr = document.createElement("tr");
          [r.type, r.score, shortDate(r.date)].forEach(function (v) {
            var td = document.createElement("td");
            td.textContent = v;
            tr.appendChild(td);
          });
          body.appendChild(tr);
        });
      }
    }
  }

  // Affichage immédiat avec les données de cet appareil, puis mise à jour par le serveur.
  renderProfile(cachedUser());
  renderProgress();

  api
    .me()
    .then(function (user) {
      if (user) {
        renderProfile(user);
        return;
      }
      if (!hasSession()) {
        location.replace("profil.html");
        return;
      } // session expirée
      if (!api.online()) {
        el("offlineNote").hidden = false;
        return;
      } // hors ligne : on garde le cache
      return api.logout().then(function () {
        location.replace("profil.html");
      }); // session refusée par le serveur
    })
    .catch(function () {
      el("offlineNote").hidden = false;
    });

  if (window.SPSync && api.online()) {
    SPSync.sync().then(renderProgress);
  }

  // --- Déconnexion ---
  var logoutBtn = el("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      setLoading(logoutBtn, true);
      api.logout().then(function () {
        location.href = "index.html";
      });
    });
  }

  // --- Informations personnelles ---
  var editForm = el("editForm"),
    accountMsg = el("accountMsg");
  if (editForm) {
    editForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideMsg(accountMsg);
      var name = el("editName").value.trim();
      var objective = el("editObjective").value;
      var phone = el("editPhone").value.trim();
      if (!name) {
        showMsg(accountMsg, "Le nom complet est requis.", "info");
        return;
      }
      var btn = editForm.querySelector('button[type="submit"]');
      setLoading(btn, true);
      api
        .updateProfile(name, objective, phone)
        .then(function (user) {
          renderProfile(user);
          showMsg(accountMsg, "Informations mises à jour.", "ok");
        })
        .catch(function (err) {
          showMsg(
            accountMsg,
            (err && err.message) ||
              err ||
              "Impossible de mettre à jour le profil.",
            "err",
          );
        })
        .finally(function () {
          setLoading(btn, false);
        });
    });
  }

  // --- Mot de passe ---
  var pwdForm = el("pwdForm"),
    pwdMsg = el("pwdMsg");
  if (pwdForm) {
    pwdForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideMsg(pwdMsg);
      var cur = el("pwdCurrent").value,
        next = el("pwdNew").value;
      if (!cur || next.length < 8) {
        showMsg(
          pwdMsg,
          "Saisis ton mot de passe actuel et un nouveau de 8 caractères minimum.",
          "info",
        );
        return;
      }
      var btn = pwdForm.querySelector('button[type="submit"]');
      setLoading(btn, true);
      api
        .changePassword(cur, next)
        .then(function () {
          showMsg(pwdMsg, "Mot de passe modifié.", "ok");
          el("pwdCurrent").value = "";
          el("pwdNew").value = "";
        })
        .catch(function (err) {
          showMsg(
            pwdMsg,
            (err && err.message) || err || "Mot de passe actuel incorrect.",
            "err",
          );
        })
        .finally(function () {
          setLoading(btn, false);
        });
    });
  }

  // --- Synchronisation ---
  var syncBtn = el("syncBtn"),
    syncStatus = el("syncStatus");
  if (syncBtn) {
    syncBtn.addEventListener("click", function () {
      if (!api.online()) {
        showMsg(syncStatus, "Serveur inaccessible.", "err");
        return;
      }
      setLoading(syncBtn, true);
      SPSync.sync()
        .then(function () {
          renderProgress();
          showMsg(
            syncStatus,
            "Progression synchronisée avec le serveur.",
            "ok",
          );
        })
        .catch(function () {
          showMsg(
            syncStatus,
            "Synchronisation impossible (hors ligne).",
            "err",
          );
        })
        .finally(function () {
          setLoading(syncBtn, false);
        });
    });
  }

  // --- Suppression du compte : mot de passe puis code e-mail obligatoire ---
  var delForm = el("delForm"), delMsg = el("delMsg"), deleteChallengeId = null;
  if (delForm) {
    var deleteBtn = el("deleteAccountBtn");
    var confirmDeleteBtn = el("confirmDeleteOtpBtn");
    delForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideMsg(delMsg);
      if (deleteChallengeId) return;
      var pwd = el("delPwd").value;
      if (!pwd) { showMsg(delMsg, "Confirme avec ton mot de passe.", "info"); return; }
      setLoading(deleteBtn, true);
      api.requestAccountDeletion(pwd).then(function (result) {
        deleteChallengeId = result.challengeId;
        el("deleteOtpBox").hidden = false;
        el("delPwd").disabled = true;
        deleteBtn.hidden = true;
        confirmDeleteBtn.hidden = false;
        showMsg(delMsg, result.message + " Saisis-le ci-dessous pour terminer.", "ok");
        el("delOtpCode").focus();
      }).catch(function (err) {
        showMsg(delMsg, (err && err.message) || err || "Impossible d’envoyer le code.", "err");
      }).finally(function () { setLoading(deleteBtn, false); });
    });
    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener("click", function () {
        var code = el("delOtpCode").value.trim();
        if (!/^\d{6}$/.test(code)) { showMsg(delMsg, "Saisis le code à 6 chiffres reçu par e-mail.", "info"); return; }
        setLoading(confirmDeleteBtn, true);
        api.confirmAccountDeletion(deleteChallengeId, code).then(function () {
          showMsg(delMsg, "Compte supprimé. Redirection…", "ok");
          setTimeout(function () { location.href = "index.html"; }, 600);
        }).catch(function (err) {
          showMsg(delMsg, (err && err.message) || err || "Code incorrect ou expiré.", "err");
        }).finally(function () { setLoading(confirmDeleteBtn, false); });
      });
    }
  }
})();
