/* SunuPermis — espace d'administration (admin.html).
   Tableau de bord, questions, utilisateurs, messages et contenus.
   Toutes les données viennent de l'API (comptes administrateur uniquement). */
(function () {
  "use strict";

  var api = window.__SP_API;
  var el = function (id) {
    return document.getElementById(id);
  };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  var THEMES = {
    panneaux: "Panneaux",
    priorites: "Priorités",
    vitesse: "Vitesse",
    securite: "Sécurité",
    depassement: "Dépassement",
    stationnement: "Stationnement",
    feux: "Feux et marquage",
    comportement: "Comportement / permis",
    manoeuvres: "Manœuvres",
    autoroute: "Autoroute",
    divers: "Divers",
  };
  var VIEWS = {
    dashboard: {
      title: "Tableau de bord",
      sub: "Vue d’ensemble de la plateforme.",
    },
    questions: {
      title: "Questions",
      sub: "Banque de questions du quiz et de l’examen blanc.",
    },
    users: { title: "Utilisateurs", sub: "Comptes inscrits sur SunuPermis." },
    messages: {
      title: "Messages",
      sub: "Messages reçus par le formulaire de contact.",
    },
    "auto-ecoles": {
      title: "Auto-écoles partenaires",
      sub: "Examine les dossiers, leurs justificatifs et les fiches publiées.",
    },
    content: {
      title: "Contenus",
      sub: "Panneaux de signalisation et vidéos pédagogiques.",
    },
  };
  var PAGE = 50;

  var S = {
    online: true,
    admin: null,
    stats: null,
    questions: [],
    users: [],
    messages: null,
    autoEcoles: [],
    panneaux: null,
    videos: null,
    qf: { q: "", theme: "", status: "" },
    qShown: PAGE,
    uf: { q: "", role: "" },
    cTab: "panneaux",
    cq: "",
    pShown: PAGE,
    ans: ["", "", "", ""],
    correct: 0,
    toDelete: null,
  };

  /* ---------- Utilitaires ---------- */
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }
  function norm(v) {
    return String(v == null ? "" : v)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }
  function themeLabel(t) {
    return THEMES[t] || (t ? t.charAt(0).toUpperCase() + t.slice(1) : "—");
  }
  function initials(name) {
    var p = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!p.length) return "?";
    return (
      p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")
    ).toUpperCase();
  }
  function fmtDate(v) {
    var d = new Date(v);
    return isNaN(d.getTime())
      ? "—"
      : d.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  }
  function fmtDateTime(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return "—";
    return (
      d.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }) +
      " à " +
      d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    );
  }
  function plural(n, one, many) {
    return n + " " + (n > 1 ? many : one);
  }
  function errText(r, fallback) {
    return (r && r.data && r.data.erreur) || fallback;
  }

  function toast(msg, kind) {
    var stack = el("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toastStack";
      stack.className = "toast-stack";
      stack.setAttribute("role", "status");
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var t = document.createElement("div");
    t.className = "toast " + (kind || "ok");
    t.textContent = msg;
    stack.appendChild(t);
    setTimeout(function () {
      t.remove();
    }, 4200);
  }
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
  function setStatus(online) {
    S.online = online;
    var n = el("admStatus");
    if (!n) return;
    n.className = "server-status " + (online ? "online" : "offline");
    n.innerHTML =
      '<span class="dot"></span>' +
      (online ? "Serveur connecté" : "Serveur inaccessible");
  }

  /* ---------- Boîtes de dialogue ---------- */
  function openDialog(d) {
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute("open", "");
    }
  }
  function closeDialog(d) {
    if (typeof d.close === "function") {
      if (d.open) d.close();
    } else {
      d.removeAttribute("open");
    }
  }
  $$("dialog.adm-dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (e.target === d) closeDialog(d);
    });
    $$("[data-close]", d).forEach(function (b) {
      b.addEventListener("click", function () {
        closeDialog(d);
      });
    });
  });
  function confirmAction(opts) {
    return new Promise(function (resolve) {
      var d = el("confirmDialog"),
        ok = el("confirmOk");
      el("confirmTitle").textContent = opts.title;
      el("confirmText").textContent = opts.text;
      ok.textContent = opts.label || "Confirmer";
      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        ok.removeEventListener("click", onOk);
        d.removeEventListener("close", onClose);
        closeDialog(d);
        resolve(v);
      }
      function onOk() {
        finish(true);
      }
      function onClose() {
        finish(false);
      }
      ok.addEventListener("click", onOk);
      d.addEventListener("close", onClose);
      openDialog(d);
    });
  }

  /* ---------- Porte d'entrée ---------- */
  function openGate(note) {
    el("adminApp").hidden = true;
    el("adminGate").classList.add("open");
    if (note) showMsg(el("adminLoginMsg"), note, "info");
  }
  function openApp() {
    el("adminGate").classList.remove("open");
    el("adminApp").hidden = false;
  }

  var gateForm = el("adminLoginForm");
  if (gateForm) {
    gateForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = el("adminLoginMsg"),
        btn = el("adminLoginBtn");
      hideMsg(msg);
      var email = el("adminEmail").value.trim(),
        pwd = el("adminPassword").value;
      if (!email || !pwd) {
        showMsg(
          msg,
          "Saisis l’e-mail et le mot de passe administrateur.",
          "info",
        );
        return;
      }
      setLoading(btn, true);
      api
        .adminLogin(email, pwd)
        .then(function () {
          showMsg(msg, "Connexion réussie…", "ok");
          setTimeout(function () {
            location.reload();
          }, 300);
        })
        .catch(function (err) {
          showMsg(
            msg,
            (err && err.message) ||
              err ||
              "Identifiants administrateur incorrects.",
            "err",
          );
          setLoading(btn, false);
        });
    });
  }
  var pwToggle = el("adminPwToggle");
  if (pwToggle) {
    pwToggle.addEventListener("click", function () {
      var input = el("adminPassword"),
        show = input.type === "password";
      input.type = show ? "text" : "password";
      pwToggle.setAttribute("aria-pressed", show ? "true" : "false");
      pwToggle.setAttribute(
        "aria-label",
        show ? "Masquer le mot de passe" : "Afficher le mot de passe",
      );
      input.focus();
    });
  }

  /* ---------- Navigation ---------- */
  function currentView() {
    var h = (location.hash || "").replace("#", "");
    return VIEWS[h] ? h : "dashboard";
  }
  function showView(name) {
    Object.keys(VIEWS).forEach(function (v) {
      el("view-" + v).hidden = v !== name;
    });
    $$("#admNav a").forEach(function (a) {
      if (a.dataset.view === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    revealActiveNav();
    el("admTitle").textContent = VIEWS[name].title;
    el("admSub").textContent = VIEWS[name].sub;
    el("addQBtn").hidden = !(name === "dashboard" || name === "questions");
    document.title = VIEWS[name].title + " — Administration — SunuPermis";
    if (name === "content") ensureContent();
    if (name === "auto-ecoles") loadAutoEcoles();
  }
  window.addEventListener("hashchange", function () {
    if (S.admin) showView(currentView());
  });

  // Sur téléphone, le menu défile horizontalement : on garde la section active visible
  // et on affiche un fondu sur le bord droit tant que d'autres entrées sont cachées.
  function updateNavFade() {
    var n = el("admNav");
    n.classList.toggle(
      "adm-nav--more",
      n.scrollWidth - n.clientWidth - n.scrollLeft > 6,
    );
  }
  function revealActiveNav() {
    var n = el("admNav"),
      cur = n.querySelector('a[aria-current="page"]');
    if (cur && n.scrollWidth > n.clientWidth) {
      var r = cur.getBoundingClientRect(),
        nr = n.getBoundingClientRect();
      if (r.left < nr.left || r.right > nr.right) {
        n.scrollLeft = Math.max(0, r.left - nr.left + n.scrollLeft - 16);
      }
    }
    updateNavFade();
  }
  el("admNav").addEventListener("scroll", updateNavFade, { passive: true });
  window.addEventListener("resize", updateNavFade);

  /* ---------- Tableau de bord ---------- */
  var KPI_ICONS = {
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    questions:
      '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7"/><path d="M12 17h.01"/>',
    messages:
      '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    panneaux:
      '<path d="M12 2l9 5v10l-9 5-9-5V7l9-5z"/><path d="M12 8v5M12 16h.01"/>',
    videos:
      '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3V9z"/>',
  };
  function kpi(tone, icon, value, label, sub) {
    return (
      '<div class="adm-kpi" data-tone="' +
      tone +
      '"><span class="adm-kpi-ico" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      KPI_ICONS[icon] +
      "</svg></span>" +
      "<div><strong>" +
      esc(value) +
      "</strong><span>" +
      esc(label) +
      "</span>" +
      (sub ? "<small>" + esc(sub) + "</small>" : "") +
      "</div></div>"
    );
  }
  function renderStats() {
    var s = S.stats,
      grid = el("statsGrid");
    if (!s) {
      grid.innerHTML =
        '<div class="adm-empty">Impossible de charger les statistiques. <button type="button" class="link-btn" data-retry>Réessayer</button></div>';
      el("activity").innerHTML = "";
      return;
    }
    var admins = s.admins || 0,
      custom = s.customQuestions || 0;
    grid.innerHTML =
      kpi(
        "green",
        "users",
        s.users,
        "Comptes",
        admins ? plural(admins, "administrateur", "administrateurs") : "",
      ) +
      kpi(
        "ochre",
        "questions",
        s.questions,
        "Questions",
        custom ? plural(custom, "ajoutée", "ajoutées") : "banque d’origine",
      ) +
      kpi("clay", "messages", s.messages, "Messages", "formulaire de contact") +
      kpi("blue", "panneaux", s.panneaux, "Panneaux", "signalisation") +
      kpi("green", "videos", s.videos, "Vidéos", "pédagogiques");
    var q = s.quizzesTaken || 0,
      x = s.examsTaken || 0,
      total = Math.max(q + x, 1);
    el("activity").innerHTML =
      '<div class="adm-act"><div class="adm-act-top"><span>Quiz terminés</span><strong>' +
      esc(q) +
      '</strong></div><div class="adm-bar"><span style="width:' +
      Math.round((q / total) * 100) +
      '%"></span></div></div>' +
      '<div class="adm-act"><div class="adm-act-top"><span>Examens blancs terminés</span><strong>' +
      esc(x) +
      '</strong></div><div class="adm-bar adm-bar--alt"><span style="width:' +
      Math.round((x / total) * 100) +
      '%"></span></div></div>' +
      '<p class="adm-help">Comptabilisés à partir des résultats synchronisés par les utilisateurs.</p>';
    setCount("cntQuestions", s.questions);
    setCount("cntUsers", s.users);
    setCount("cntMessages", s.messages);
    revealActiveNav();
  }
  function setCount(id, n) {
    var node = el(id);
    if (!node) return;
    if (typeof n === "number") {
      node.textContent = String(n);
      node.hidden = false;
    } else {
      node.hidden = true;
    }
  }
  function renderRecent() {
    var ul = el("recentUsers");
    var users = S.users
      .slice()
      .sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      })
      .slice(0, 5);
    ul.innerHTML = users.length
      ? users
          .map(function (u) {
            return (
              '<li><span class="adm-avatar sm" aria-hidden="true">' +
              esc(initials(u.name || u.email)) +
              "</span>" +
              '<div class="adm-li-text"><strong>' +
              esc(u.name || u.email) +
              "</strong><span>" +
              esc(u.email) +
              "</span></div>" +
              "<time>" +
              esc(fmtDate(u.createdAt)) +
              "</time></li>"
            );
          })
          .join("")
      : '<li class="adm-empty">Aucun compte pour le moment.</li>';

    var ml = el("recentMessages");
    var msgs = (S.messages || []).slice(0, 4);
    ml.innerHTML = msgs.length
      ? msgs
          .map(function (m) {
            return (
              '<li><span class="adm-avatar sm alt" aria-hidden="true">' +
              esc(initials(m.nom)) +
              "</span>" +
              '<div class="adm-li-text"><strong>' +
              esc(m.nom) +
              "</strong><span>" +
              esc(m.sujet || m.message) +
              "</span></div>" +
              "<time>" +
              esc(fmtDate(m.dateEnvoi)) +
              "</time></li>"
            );
          })
          .join("")
      : '<li class="adm-empty">' +
        (S.messages === null
          ? "Messages indisponibles."
          : "Aucun message pour le moment.") +
        "</li>";
  }

  /* ---------- Questions ---------- */
  function fillThemeSelects() {
    var opts = Object.keys(THEMES)
      .map(function (k) {
        return '<option value="' + k + '">' + esc(THEMES[k]) + "</option>";
      })
      .join("");
    el("qCat").innerHTML = opts;
    el("qThemeFilter").insertAdjacentHTML("beforeend", opts);
  }
  function filteredQuestions() {
    var f = S.qf,
      q = norm(f.q);
    return S.questions.filter(function (x) {
      if (f.theme && x.theme !== f.theme) return false;
      if (f.status === "verified" && !x.verified) return false;
      if (f.status === "unverified" && x.verified) return false;
      if (f.status === "custom" && !x.custom) return false;
      if (
        q &&
        norm(x.q + " " + themeLabel(x.theme) + " " + (x.source || "")).indexOf(
          q,
        ) === -1
      )
        return false;
      return true;
    });
  }
  function renderQuestions() {
    var list = filteredQuestions(),
      body = el("qTableBody");
    var shown = list.slice(0, S.qShown);
    body.innerHTML = shown.length
      ? shown
          .map(function (x) {
            var badges =
              (x.verified
                ? '<span class="adm-chip ok">Vérifiée</span>'
                : '<span class="adm-chip warn">À confirmer</span>') +
              (x.custom ? ' <span class="adm-chip info">Ajoutée</span>' : "");
            return (
              '<tr><td data-label="Thème"><span class="adm-chip">' +
              esc(themeLabel(x.theme)) +
              "</span></td>" +
              '<td data-label="Question" class="adm-q"><button type="button" class="adm-linkbtn" data-open-q="' +
              esc(x.id) +
              '">' +
              esc(x.q) +
              "</button></td>" +
              '<td data-label="Statut">' +
              badges +
              "</td>" +
              '<td data-label="Source" class="adm-src">' +
              (x.source ? esc(x.source) : '<span class="adm-muted">—</span>') +
              "</td>" +
              '<td data-label="Actions" class="adm-actions"><button type="button" class="btn btn-outline btn-sm" data-open-q="' +
              esc(x.id) +
              '">Voir</button>' +
              (x.custom
                ? ' <button type="button" class="btn btn-danger btn-sm" data-del-q="' +
                  esc(x.id) +
                  '">Supprimer</button>'
                : "") +
              "</td></tr>"
            );
          })
          .join("")
      : '<tr><td colspan="5" class="adm-empty">Aucune question ne correspond à ta recherche.</td></tr>';
    el("qCount").textContent = S.questions.length
      ? plural(list.length, "question", "questions") +
        (list.length !== S.questions.length ? " sur " + S.questions.length : "")
      : "";
    var more = el("qMore");
    more.hidden = list.length <= S.qShown;
    if (!more.hidden)
      more.textContent =
        "Afficher plus (" + (list.length - S.qShown) + " restantes)";
  }
  function findQuestion(id) {
    for (var i = 0; i < S.questions.length; i++)
      if (String(S.questions[i].id) === String(id)) return S.questions[i];
    return null;
  }
  function openDetail(id) {
    var x = findQuestion(id);
    if (!x) return;
    var reps = (x.rep || [])
      .map(function (r, i) {
        var ok = i === x.correct;
        return (
          '<li class="' +
          (ok ? "ok" : "") +
          '"><span class="adm-letter">' +
          String.fromCharCode(65 + i) +
          "</span><span>" +
          esc(r) +
          "</span>" +
          (ok ? "<em>Bonne réponse</em>" : "") +
          "</li>"
        );
      })
      .join("");
    el("detailBody").innerHTML =
      '<p class="adm-detail-meta"><span class="adm-chip">' +
      esc(themeLabel(x.theme)) +
      "</span> " +
      (x.verified
        ? '<span class="adm-chip ok">Vérifiée</span>'
        : '<span class="adm-chip warn">À confirmer</span>') +
      (x.custom ? ' <span class="adm-chip info">Ajoutée</span>' : "") +
      "</p>" +
      '<p class="adm-detail-q">' +
      esc(x.q) +
      '</p><ol class="adm-answers">' +
      reps +
      "</ol>" +
      (x.exp ? "<h3>Explication</h3><p>" + esc(x.exp) + "</p>" : "") +
      '<p class="adm-help">Source : ' +
      (x.source ? esc(x.source) : "non renseignée") +
      " · Identifiant : " +
      esc(x.id) +
      "</p>";
    var del = el("detailDelete");
    del.hidden = !x.custom;
    del.dataset.id = x.custom ? String(x.id) : "";
    openDialog(el("detailDialog"));
  }
  function deleteQuestion(id) {
    var x = findQuestion(id);
    if (!x || !x.custom) return;
    confirmAction({
      title: "Supprimer cette question ?",
      text:
        "Cette action est définitive : « " +
        (x.q.length > 90 ? x.q.slice(0, 90) + "…" : x.q) +
        " »",
      label: "Supprimer",
    }).then(function (yes) {
      if (!yes) return;
      closeDialog(el("detailDialog"));
      api
        .adminDeleteQuestion(id)
        .then(function (r) {
          if (r && r.ok === false) {
            toast(errText(r, "Suppression impossible."), "err");
            return;
          }
          toast("Question supprimée.", "ok");
          return Promise.all([loadQuestions(), loadStats()]);
        })
        .catch(function (e) {
          toast((e && e.message) || "Suppression impossible.", "err");
        });
    });
  }

  /* ---------- Formulaire « Nouvelle question » ---------- */
  function renderAnswers(focusIdx) {
    var box = el("qAnswers");
    box.innerHTML = S.ans
      .map(function (v, i) {
        var L = String.fromCharCode(65 + i);
        return (
          '<div class="adm-ans"><input type="radio" name="qCorrect" value="' +
          i +
          '"' +
          (S.correct === i ? " checked" : "") +
          ' aria-label="Bonne réponse : réponse ' +
          L +
          '">' +
          '<input type="text" class="q-answer" data-i="' +
          i +
          '" maxlength="200" placeholder="Réponse ' +
          L +
          '" aria-label="Réponse ' +
          L +
          '" value="' +
          esc(v) +
          '">' +
          (S.ans.length > 2
            ? '<button type="button" class="adm-iconbtn" data-rm="' +
              i +
              '" aria-label="Retirer la réponse ' +
              L +
              '">×</button>'
            : "") +
          "</div>"
        );
      })
      .join("");
    el("qAddAnswer").hidden = S.ans.length >= 6;
    if (typeof focusIdx === "number") {
      var inp = box.querySelector('.q-answer[data-i="' + focusIdx + '"]');
      if (inp) inp.focus();
    }
  }
  function resetQuestionForm() {
    S.ans = ["", "", "", ""];
    S.correct = 0;
    el("addQForm").reset();
    hideMsg(el("qFormMsg"));
    renderAnswers();
  }
  el("qAnswers").addEventListener("input", function (e) {
    var t = e.target;
    if (t.classList.contains("q-answer")) S.ans[Number(t.dataset.i)] = t.value;
  });
  el("qAnswers").addEventListener("change", function (e) {
    if (e.target.name === "qCorrect") S.correct = Number(e.target.value);
  });
  el("qAnswers").addEventListener("click", function (e) {
    var rm = e.target.closest("[data-rm]");
    if (!rm) return;
    var i = Number(rm.dataset.rm);
    S.ans.splice(i, 1);
    if (S.correct === i) S.correct = 0;
    else if (S.correct > i) S.correct -= 1;
    renderAnswers(Math.min(i, S.ans.length - 1));
  });
  el("qAddAnswer").addEventListener("click", function () {
    if (S.ans.length >= 6) return;
    S.ans.push("");
    renderAnswers(S.ans.length - 1);
  });
  function openQuestionDialog() {
    resetQuestionForm();
    openDialog(el("qDialog"));
    setTimeout(function () {
      el("qText").focus();
    }, 30);
  }
  el("addQBtn").addEventListener("click", openQuestionDialog);

  el("addQForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = el("qFormMsg"),
      btn = el("saveQBtn");
    hideMsg(msg);
    var theme = el("qCat").value,
      q = el("qText").value.trim();
    var exp = el("qExp").value.trim(),
      source = el("qSource").value.trim(),
      verified = el("qVerified").checked;
    if (q.length < 5) {
      showMsg(msg, "La question doit contenir au moins 5 caractères.", "info");
      el("qText").focus();
      return;
    }
    var rep = [],
      correct = -1;
    S.ans.forEach(function (v, i) {
      var t = v.trim();
      if (!t) return;
      if (i === S.correct) correct = rep.length;
      rep.push(t);
    });
    if (rep.length < 2) {
      showMsg(msg, "Renseigne au moins deux réponses.", "info");
      return;
    }
    if (correct < 0) {
      showMsg(
        msg,
        "La bonne réponse cochée est vide : coche une réponse renseignée.",
        "info",
      );
      return;
    }
    if (verified && !source) {
      showMsg(msg, "Une question vérifiée doit indiquer sa source.", "info");
      el("qSource").focus();
      return;
    }
    setLoading(btn, true);
    api
      .adminAddQuestion({
        theme: theme,
        q: q,
        rep: rep,
        correct: correct,
        exp: exp,
        source: source,
        verified: verified,
      })
      .then(function (r) {
        if (r && r.ok === false) {
          showMsg(
            msg,
            errText(r, "Impossible d’enregistrer la question."),
            "err",
          );
          return;
        }
        closeDialog(el("qDialog"));
        toast("Question ajoutée à la banque.", "ok");
        return Promise.all([loadQuestions(), loadStats()]);
      })
      .catch(function (err) {
        showMsg(
          msg,
          (err && err.message) || "Impossible d’enregistrer la question.",
          "err",
        );
      })
      .finally(function () {
        setLoading(btn, false);
      });
  });

  /* ---------- Utilisateurs ---------- */
  function renderUsers() {
    var f = S.uf,
      q = norm(f.q);
    var list = S.users
      .filter(function (u) {
        if (f.role && (u.role || "user") !== f.role) return false;
        return (
          !q || norm((u.name || "") + " " + (u.email || "")).indexOf(q) !== -1
        );
      })
      .sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    el("userTableBody").innerHTML = list.length
      ? list
          .map(function (u) {
            var admin = u.role === "admin";
            return (
              '<tr><td data-label="Utilisateur"><div class="adm-user"><span class="adm-avatar sm' +
              (admin ? " alt" : "") +
              '" aria-hidden="true">' +
              esc(initials(u.name || u.email)) +
              "</span>" +
              '<div class="adm-li-text"><strong>' +
              esc(u.name || "—") +
              "</strong><span>" +
              esc(u.email) +
              "</span></div></div></td>" +
              '<td data-label="Rôle"><span class="adm-chip ' +
              (admin ? "info" : "") +
              '">' +
              (admin ? "Administrateur" : "Apprenant") +
              "</span></td>" +
              '<td data-label="Objectif">' +
              (u.objective
                ? esc(u.objective)
                : '<span class="adm-muted">—</span>') +
              "</td>" +
              '<td data-label="Inscrit le">' +
              esc(fmtDate(u.createdAt)) +
              "</td>" +
              '<td data-label="Quiz">' +
              esc(u.quizzes != null ? u.quizzes : 0) +
              "</td>" +
              '<td data-label="Examens">' +
              esc(u.exams != null ? u.exams : 0) +
              "</td></tr>"
            );
          })
          .join("")
      : '<tr><td colspan="6" class="adm-empty">Aucun utilisateur ne correspond.</td></tr>';
    el("uCount").textContent = S.users.length
      ? plural(list.length, "compte", "comptes") +
        (list.length !== S.users.length ? " sur " + S.users.length : "")
      : "";
  }

  /* ---------- Messages ---------- */
  function renderMessages() {
    var box = el("messagesList"),
      list = S.messages;
    if (list === null) {
      box.innerHTML =
        '<div class="adm-empty">Impossible de charger les messages.</div>';
      el("mCount").textContent = "";
      return;
    }
    el("mCount").textContent = list.length
      ? plural(list.length, "message", "messages")
      : "";
    box.innerHTML = list.length
      ? list
          .map(function (m) {
            var tel = String(m.telephone || "").replace(/[^\d+]/g, "");
            return (
              '<article class="adm-msg"><header><span class="adm-avatar sm alt" aria-hidden="true">' +
              esc(initials(m.nom)) +
              "</span>" +
              '<div class="adm-li-text"><strong>' +
              esc(m.nom) +
              "</strong>" +
              (tel
                ? '<a href="tel:' + esc(tel) + '">' + esc(m.telephone) + "</a>"
                : "<span>—</span>") +
              "</div>" +
              "<time>" +
              esc(fmtDateTime(m.dateEnvoi)) +
              "</time></header>" +
              (m.sujet ? "<h3>" + esc(m.sujet) + "</h3>" : "") +
              "<p>" +
              esc(m.message) +
              "</p></article>"
            );
          })
          .join("")
      : '<div class="adm-empty">Aucun message pour le moment.</div>';
  }

  /* ---------- Contenus (panneaux, vidéos) ---------- */
  function fetchJson(path) {
    return fetch(((api.cfg && api.cfg.base) || "/") + path, {
      headers: { Accept: "application/json" },
    })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (d) {
        return d.results || d.items || (Array.isArray(d) ? d : []);
      });
  }
  function ensureContent() {
    if (S.panneaux === null) {
      fetchJson("api/panneaux")
        .then(function (l) {
          S.panneaux = l;
          renderContent();
        })
        .catch(function () {
          S.panneaux = [];
          renderContent(true);
        });
    }
    if (S.videos === null) {
      fetchJson("api/videos")
        .then(function (l) {
          S.videos = l;
          renderContent();
        })
        .catch(function () {
          S.videos = [];
          renderContent(true);
        });
    }
    renderContent();
  }
  function renderContent(failed) {
    var q = norm(S.cq);
    var P = (S.panneaux || []).filter(function (p) {
      return (
        !q ||
        norm(
          (p.nom || "") +
            " " +
            (p.cat || "") +
            " " +
            (p.signif || "") +
            " " +
            (p.code || ""),
        ).indexOf(q) !== -1
      );
    });
    var V = (S.videos || []).filter(function (v) {
      return (
        !q ||
        norm(
          (v.titre || "") + " " + (v.cat || "") + " " + (v.niveau || ""),
        ).indexOf(q) !== -1
      );
    });
    setText("pCount", S.panneaux ? String(S.panneaux.length) : "");
    setText("vCount", S.videos ? String(S.videos.length) : "");
    var pb = el("pTableBody");
    pb.innerHTML =
      P.slice(0, S.pShown)
        .map(function (p) {
          return (
            '<tr><td data-label="Panneau"><img class="adm-thumb" src="' +
            esc(p.image || "") +
            '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></td>' +
            '<td data-label="Nom"><strong>' +
            esc(p.nom || p.code) +
            "</strong></td>" +
            '<td data-label="Catégorie"><span class="adm-chip">' +
            esc(p.cat || "—") +
            "</span></td>" +
            '<td data-label="Signification" class="adm-src">' +
            esc(p.signif || "") +
            "</td></tr>"
          );
        })
        .join("") ||
      '<tr><td colspan="4" class="adm-empty">' +
        (S.panneaux === null
          ? "Chargement…"
          : failed
            ? "Impossible de charger les panneaux."
            : "Aucun panneau.") +
        "</td></tr>";
    el("pMore").hidden = P.length <= S.pShown;
    if (!el("pMore").hidden)
      el("pMore").textContent =
        "Afficher plus (" + (P.length - S.pShown) + " restants)";
    el("vTableBody").innerHTML =
      V.map(function (v) {
        return (
          '<tr><td data-label="Titre"><strong>' +
          esc(v.titre) +
          "</strong></td>" +
          '<td data-label="Catégorie"><span class="adm-chip">' +
          esc(v.cat || "—") +
          "</span></td>" +
          '<td data-label="Niveau">' +
          esc(v.niveau || "—") +
          "</td>" +
          '<td data-label="Durée">' +
          esc(v.duree || "—") +
          "</td></tr>"
        );
      }).join("") ||
      '<tr><td colspan="4" class="adm-empty">' +
        (S.videos === null ? "Chargement…" : "Aucune vidéo.") +
        "</td></tr>";
  }
  function setText(id, v) {
    var n = el(id);
    if (n) n.textContent = v;
  }
  $$("#contentTabs [data-ctab]").forEach(function (b) {
    b.addEventListener("click", function () {
      S.cTab = b.dataset.ctab;
      $$("#contentTabs [data-ctab]").forEach(function (x) {
        var on = x === b;
        x.classList.toggle("active", on);
        x.setAttribute("aria-selected", on ? "true" : "false");
      });
      el("ctab-panneaux").hidden = S.cTab !== "panneaux";
      el("ctab-videos").hidden = S.cTab !== "videos";
    });
  });

  /* ---------- Dossiers auto-écoles partenaires ---------- */
  function schoolStatusLabel(status) {
    return status === "verifiee" ? "Vérifiée" : status === "rejetee" ? "Rejetée" : "En attente";
  }
  function schoolField(label, value) {
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) return "";
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(Array.isArray(value) ? value.join(", ") : value) + '</dd></div>';
  }
  function renderAutoEcoles() {
    var host = el("autoEcolesList");
    if (!host) return;
    if (S.autoEcoles === null) {
      el("schoolCount").textContent = "Impossible de charger les dossiers.";
      host.innerHTML = '<div class="adm-empty">Le service est inaccessible. <button type="button" class="link-btn" data-retry-schools>Réessayer</button></div>';
      return;
    }
    el("schoolCount").textContent = plural(S.autoEcoles.length, "dossier", "dossiers");
    if (!S.autoEcoles.length) {
      host.innerHTML = '<div class="adm-empty">Aucun dossier auto-école pour ce filtre.</div>';
      return;
    }
    host.innerHTML = S.autoEcoles.map(function (school) {
      var agreement = school.documents && school.documents.agrement;
      var logo = school.documents && school.documents.logo;
      var details = [
        schoolField("Responsable", school.nomResponsable),
        schoolField("Téléphone", school.telephone),
        schoolField("E-mail", school.email),
        schoolField("Adresse", school.adresse),
        schoolField("Région / ville", [school.regionNom, school.ville].filter(Boolean).join(" · ")),
        schoolField("Google Maps", school.mapsUrl),
        schoolField("Coordonnées", school.latitude + ", " + school.longitude),
        schoolField("Tarif déclaré", school.tarif),
        schoolField("Durée de formation", school.dureeFormation),
        schoolField("Documents pour les apprenants", school.documentsNecessaires),
        schoolField("Catégories enseignées", school.categoriesPermis),
        schoolField("Horaires", school.horaires),
        schoolField("Paiements", school.modesPaiement),
        schoolField("Paiement échelonné", school.paiementEchelonne ? "Oui" : "Non"),
        schoolField("NINEA", school.ninea),
        schoolField("RCCM", school.rccm || "Non renseigné"),
        schoolField("Numéro d’agrément", school.agrementNumero),
        schoolField("Adresse sur l’agrément", school.agrementAdresse),
        schoolField("Date de délivrance", fmtDate(school.agrementDate)),
        school.reviewNote ? schoolField("Motif de la décision précédente", school.reviewNote) : ""
      ].filter(Boolean).join("");
      return '<article class="adm-school-card" data-school-card="' + esc(school.id) + '">' +
        '<header class="adm-school-head"><div><span class="adm-school-status status-' + esc(school.status) + '">' + esc(schoolStatusLabel(school.status)) + '</span><h3>' + esc(school.nom) + '</h3><p>Reçu le ' + esc(fmtDate(school.createdAt)) + ' · Réf. SP-' + esc(String(school.id).slice(0, 8).toUpperCase()) + '</p></div></header>' +
        '<dl class="adm-school-facts">' + details + '</dl>' +
        '<div class="adm-school-files"><strong>Justificatifs privés</strong>' +
        (agreement ? '<button type="button" class="btn btn-outline btn-sm" data-school-file="agrement" data-school-id="' + esc(school.id) + '">Consulter l’agrément · ' + esc(agreement.name) + '</button>' : '<span>Aucun agrément joint.</span>') +
        (logo ? '<button type="button" class="btn btn-outline btn-sm" data-school-file="logo" data-school-id="' + esc(school.id) + '">Consulter le logo</button>' : '<span>Logo non fourni.</span>') +
        '</div><div class="adm-school-review"><label for="schoolDecision-' + esc(school.id) + '">Décision</label><select id="schoolDecision-' + esc(school.id) + '" data-school-decision>' +
        '<option value="en_attente"' + (school.status === "en_attente" ? " selected" : "") + '>En attente</option>' +
        '<option value="verifiee"' + (school.status === "verifiee" ? " selected" : "") + '>Vérifiée — publier dans l’annuaire</option>' +
        '<option value="rejetee"' + (school.status === "rejetee" ? " selected" : "") + '>Rejetée</option></select>' +
        '<label for="schoolNote-' + esc(school.id) + '">Motif à transmettre en cas de rejet</label><textarea id="schoolNote-' + esc(school.id) + '" data-school-note rows="2" maxlength="600" placeholder="Précise les éléments à corriger">' + esc(school.reviewNote || "") + '</textarea>' +
        '<button type="button" class="btn btn-primary btn-sm" data-save-school="' + esc(school.id) + '">Enregistrer la décision</button></div></article>';
    }).join("");
  }
  function loadAutoEcoles() {
    if (!api || !el("autoEcolesList")) return Promise.resolve();
    S.autoEcoles = null;
    el("schoolCount").textContent = "Chargement des dossiers…";
    var filter = el("schoolStatusFilter").value;
    return api.adminAutoEcoles(filter).then(function (r) {
      S.autoEcoles = r && r.ok ? r.data.autoEcoles || [] : null;
      renderAutoEcoles();
    }).catch(function () {
      S.autoEcoles = null;
      renderAutoEcoles();
    });
  }
  el("schoolStatusFilter").addEventListener("change", loadAutoEcoles);
  el("refreshAutoEcoles").addEventListener("click", loadAutoEcoles);
  el("autoEcolesList").addEventListener("click", function (event) {
    var fileButton = event.target.closest("[data-school-file]");
    if (fileButton) {
      api.adminAutoEcoleFile(fileButton.dataset.schoolId, fileButton.dataset.schoolFile).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      }).catch(function (error) { toast(error.message || "Justificatif indisponible.", "err"); });
      return;
    }
    var saveButton = event.target.closest("[data-save-school]");
    if (!saveButton) return;
    var card = saveButton.closest("[data-school-card]");
    var id = saveButton.dataset.saveSchool;
    var status = card.querySelector("[data-school-decision]").value;
    var reviewNote = card.querySelector("[data-school-note]").value.trim();
    if (status === "rejetee" && reviewNote.length < 5) {
      toast("Ajoute un motif de rejet précis (5 caractères minimum).", "err");
      card.querySelector("[data-school-note]").focus();
      return;
    }
    saveButton.disabled = true;
    api.adminUpdateAutoEcoleStatus(id, status, reviewNote).then(function (r) {
      if (!r || !r.ok) throw new Error(errText(r, "La décision n’a pas été enregistrée."));
      toast("Décision enregistrée : " + schoolStatusLabel(status) + ".", "ok");
      return loadAutoEcoles();
    }).catch(function (error) { toast(error.message || "La décision n’a pas été enregistrée.", "err"); })
      .finally(function () { saveButton.disabled = false; });
  });

  /* ---------- Chargement des données ---------- */
  function loadStats() {
    return api
      .adminStats()
      .then(function (r) {
        S.stats = r && r.ok ? r.data : null;
        renderStats();
      })
      .catch(function () {
        S.stats = null;
        renderStats();
      });
  }
  function loadQuestions() {
    return api
      .adminQuestions({ limit: 200 })
      .then(function (r) {
        S.questions = r && r.ok ? r.data.results || r.data.questions || [] : [];
        renderQuestions();
      })
      .catch(function () {
        S.questions = [];
        renderQuestions();
      });
  }
  function loadUsers() {
    return api
      .adminUsers()
      .then(function (r) {
        S.users = r && r.ok ? r.data.results || r.data.users || [] : [];
        renderUsers();
        renderRecent();
      })
      .catch(function () {
        S.users = [];
        renderUsers();
        renderRecent();
      });
  }
  function loadMessages() {
    return api
      .adminMessages()
      .then(function (r) {
        S.messages =
          r && r.ok
            ? (r.data.messages || []).slice().sort(function (a, b) {
                return new Date(b.dateEnvoi) - new Date(a.dateEnvoi);
              })
            : null;
        renderMessages();
        renderRecent();
      })
      .catch(function () {
        S.messages = null;
        renderMessages();
        renderRecent();
      });
  }
  function loadAll() {
    return Promise.all([
      loadStats(),
      loadQuestions(),
      loadUsers(),
      loadMessages(),
    ]);
  }

  /* ---------- Évènements d'interface ---------- */
  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(null, a);
      }, ms);
    };
  }
  el("qSearch").addEventListener(
    "input",
    debounce(function () {
      S.qf.q = el("qSearch").value;
      S.qShown = PAGE;
      renderQuestions();
    }, 120),
  );
  el("qThemeFilter").addEventListener("change", function () {
    S.qf.theme = this.value;
    S.qShown = PAGE;
    renderQuestions();
  });
  el("qStatusFilter").addEventListener("change", function () {
    S.qf.status = this.value;
    S.qShown = PAGE;
    renderQuestions();
  });
  el("qMore").addEventListener("click", function () {
    S.qShown += PAGE;
    renderQuestions();
  });
  el("uSearch").addEventListener(
    "input",
    debounce(function () {
      S.uf.q = el("uSearch").value;
      renderUsers();
    }, 120),
  );
  el("uRoleFilter").addEventListener("change", function () {
    S.uf.role = this.value;
    renderUsers();
  });
  el("cSearch").addEventListener(
    "input",
    debounce(function () {
      S.cq = el("cSearch").value;
      S.pShown = PAGE;
      renderContent();
    }, 120),
  );
  el("pMore").addEventListener("click", function () {
    S.pShown += PAGE;
    renderContent();
  });

  el("qTableBody").addEventListener("click", function (e) {
    var open = e.target.closest("[data-open-q]"),
      del = e.target.closest("[data-del-q]");
    if (open) openDetail(open.dataset.openQ);
    else if (del) deleteQuestion(del.dataset.delQ);
  });
  el("detailDelete").addEventListener("click", function () {
    if (this.dataset.id) deleteQuestion(this.dataset.id);
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest('[data-shortcut="new-question"]'))
      openQuestionDialog();
    if (e.target.closest("[data-retry]")) loadAll();
  });
  el("admLogout").addEventListener("click", function () {
    setLoading(this, true);
    api.logout().then(function () {
      location.href = "admin.html";
    });
  });

  /* ---------- Démarrage ---------- */
  function checkAdmin() {
    if (!api || !api.online()) return Promise.resolve(null);
    return api
      .me()
      .then(function (u) {
        return u && u.role === "admin" ? u : null;
      })
      .catch(function () {
        return null;
      });
  }
  function init() {
    if (!api) {
      setTimeout(function () {
        api = window.__SP_API;
        if (api) init();
      }, 250);
      return;
    }
    fillThemeSelects();
    renderAnswers();
    setStatus(api.online());
    api.on("onlinechange", setStatus);
    checkAdmin().then(function (u) {
      if (!u) {
        openGate(
          api.online()
            ? ""
            : "Serveur inaccessible : impossible de vérifier ton accès pour le moment.",
        );
        return;
      }
      S.admin = u;
      el("admName").textContent = u.name || "Administrateur";
      el("admEmail").textContent = u.email || "";
      el("admAvatar").textContent = initials(u.name || u.email);
      openApp();
      showView(currentView());
      loadAll();
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
