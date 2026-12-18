(function () {
  "use strict";
  var SESSION_KEY = "sp_auto_ecole_session";
  var base = window.__SP_API && window.__SP_API.cfg ? window.__SP_API.cfg.base : "/";
  var registerTab = document.getElementById("registerTab");
  var loginTab = document.getElementById("loginTab");
  var registerPanel = document.getElementById("registerPanel");
  var loginPanel = document.getElementById("loginPanel");
  var accountPanel = document.getElementById("schoolAccountPanel");
  var form = document.getElementById("schoolRegisterForm");
  var token = "";

  function getToken() {
    try { return localStorage.getItem(SESSION_KEY) || ""; } catch (_error) { return ""; }
  }
  function saveToken(value) {
    token = value || "";
    try {
      if (token) localStorage.setItem(SESSION_KEY, token);
      else localStorage.removeItem(SESSION_KEY);
    } catch (_error) {}
  }
  function setMessage(id, message, kind) {
    var node = document.getElementById(id);
    node.textContent = message || "";
    node.className = "form-msg" + (message ? " show " + (kind || "info") : "");
  }
  function switchTab(name) {
    var isLogin = name === "login";
    registerTab.hidden = false;
    loginTab.hidden = false;
    accountPanel.hidden = true;
    registerPanel.hidden = isLogin;
    loginPanel.hidden = !isLogin;
    registerTab.classList.toggle("active", !isLogin);
    loginTab.classList.toggle("active", isLogin);
    registerTab.setAttribute("aria-selected", isLogin ? "false" : "true");
    loginTab.setAttribute("aria-selected", isLogin ? "true" : "false");
    registerTab.tabIndex = isLogin ? -1 : 0;
    loginTab.tabIndex = isLogin ? 0 : -1;
  }
  function request(url, method, body, needsAuth) {
    var headers = { "Content-Type": "application/json; charset=utf-8" };
    if (needsAuth && token) headers.Authorization = "Bearer " + token;
    return fetch(base + "api/auto-ecoles" + url, {
      method: method || "GET",
      headers: headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok) throw new Error(data.erreur || "Le service est momentanément indisponible.");
        return data;
      });
    });
  }
  function readFile(input, maxBytes, required) {
    return new Promise(function (resolve, reject) {
      var file = input && input.files && input.files[0];
      if (!file) return required ? reject(new Error("Sélectionne la copie de l’agrément.")) : resolve(null);
      if (file.size > maxBytes) return reject(new Error("Le fichier « " + file.name + " » dépasse la taille autorisée."));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Lecture du fichier impossible.")); };
      reader.onload = function () { resolve({ name: file.name, type: file.type, data: String(reader.result || "") }); };
      reader.readAsDataURL(file);
    });
  }
  function showAccount(school, reference, note) {
    registerPanel.hidden = true;
    loginPanel.hidden = true;
    registerTab.hidden = true;
    loginTab.hidden = true;
    accountPanel.hidden = false;
    setMessage("accountMessage", note || "", "info");
    var card = document.getElementById("accountStatusCard");
    var labels = {
      en_attente: { title: "En attente", copy: "Votre dossier a bien été reçu. Il sera examiné par l’équipe SunuPermis." },
      verifiee: { title: "Vérifiée", copy: "Les informations ont été contrôlées. Votre fiche est publiée dans l’annuaire des partenaires." },
      rejetee: { title: "Rejetée", copy: school.reviewNote || "La vérification n’a pas abouti. Consultez le motif ci-dessous et contactez SunuPermis pour les suites." }
    };
    var status = labels[school.status] || labels.en_attente;
    card.className = "account-status-card status-" + (school.status || "en_attente");
    card.replaceChildren();
    var heading = document.createElement("strong");
    heading.textContent = status.title;
    var body = document.createElement("p");
    body.textContent = status.copy;
    card.append(heading, body);
    var steps = document.getElementById("accountSteps");
    steps.replaceChildren();
    ["Inscription", "Vérification", "Validation", "Publication"].forEach(function (label, index) {
      var item = document.createElement("div");
      var number = document.createElement("span");
      var title = document.createElement("strong");
      number.textContent = "0" + (index + 1);
      title.textContent = label;
      item.append(number, title);
      if ((school.status === "en_attente" && index < 2) || school.status === "verifiee" || school.status === "rejetee" && index < 2) item.classList.add("step-done");
      steps.appendChild(item);
    });
    document.getElementById("schoolReference").textContent = reference || "SP-" + String(school.id || "").slice(0, 8).toUpperCase();
    document.getElementById("schoolAccountName").textContent = (school.nom || "Votre auto-école") + " · " + (school.email || "");
    document.getElementById("publishedDirectoryLink").hidden = school.status !== "verifiee";
    var enrollmentsPanel = document.getElementById("schoolEnrollmentsPanel");
    enrollmentsPanel.hidden = school.status !== "verifiee";
    if (school.status === "verifiee") loadEnrollments();
  }
  function formatXof(value) {
    var amount = Number(value);
    if (!Number.isFinite(amount)) return "—";
    return window.SPFormatXof ? window.SPFormatXof(amount) : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amount) + " FCFA";
  }
  function enrollmentStatus(status) {
    var labels = {
      pending_payment: "En attente de paiement",
      pending_validation: "Paiement reçu · À valider",
      approved: "Inscription acceptée",
      refund_pending: "Remboursement à traiter",
      refunded: "Remboursement confirmé",
      rejected: "Refusée"
    };
    return labels[status] || "Statut inconnu";
  }
  function renderEnrollments(items) {
    var list = document.getElementById("schoolEnrollmentsList");
    list.replaceChildren();
    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "portal-login-hint";
      empty.textContent = "Aucune inscription n'est disponible pour le moment.";
      list.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var card = document.createElement("article");
      card.className = "card school-enrollment-card";
      var title = document.createElement("h4");
      title.textContent = item.student && item.student.name ? item.student.name : "Apprenant";
      var email = document.createElement("p");
      email.textContent = item.student && item.student.email ? item.student.email : "";
      var status = document.createElement("p");
      status.className = "badge badge-accent";
      status.textContent = enrollmentStatus(item.status);
      var amount = document.createElement("p");
      amount.textContent = "Montant payé : " + formatXof(item.amountXof);
      var share = document.createElement("p");
      share.textContent = "Part brute de l'auto-école (95 %) : " + formatXof(item.schoolShareXof);
      var commission = document.createElement("p");
      commission.textContent = "Commission SunuPermis (5 %) : " + formatXof(item.platformCommissionXof);
      var payment = document.createElement("p");
      payment.textContent = "Paiement : " + (item.payment && item.payment.status === "successful" ? "confirmé" : (item.payment && item.payment.status) || "non confirmé");
      card.append(title, email, status, amount, share, commission, payment);
      if (item.student && item.student.details && typeof item.student.details === "object") {
        Object.keys(item.student.details).slice(0, 8).forEach(function (key) {
          var value = item.student.details[key];
          if (value == null || typeof value === "object" || String(value).trim() === "") return;
          var detail = document.createElement("p");
          detail.textContent = key + " : " + String(value).slice(0, 240);
          card.appendChild(detail);
        });
      }
      if (item.status === "pending_validation") {
        var actions = document.createElement("div");
        actions.className = "offer-contact-links";
        var accept = document.createElement("button");
        accept.type = "button";
        accept.className = "btn btn-primary btn-sm";
        accept.textContent = "Accepter l'inscription";
        accept.addEventListener("click", function () {
          accept.disabled = true;
          request("/enrollments/" + encodeURIComponent(item.id), "PATCH", { decision: "approved" }, true)
            .then(function () { loadEnrollments(); })
            .catch(function (error) { window.alert(error.message); accept.disabled = false; });
        });
        var reject = document.createElement("button");
        reject.type = "button";
        reject.className = "btn btn-outline btn-sm";
        reject.textContent = "Refuser";
        reject.addEventListener("click", function () {
          var reason = window.prompt("Indique le motif du refus (5 caractères minimum).");
          if (reason === null) return;
          reject.disabled = true;
          request("/enrollments/" + encodeURIComponent(item.id), "PATCH", { decision: "rejected", reason: reason }, true)
            .then(function () { loadEnrollments(); })
            .catch(function (error) { window.alert(error.message); reject.disabled = false; });
        });
        actions.append(accept, reject);
        card.appendChild(actions);
      }
      list.appendChild(card);
    });
  }
  function loadEnrollments() {
    var panel = document.getElementById("schoolEnrollmentsPanel");
    if (panel.hidden) return Promise.resolve();
    var list = document.getElementById("schoolEnrollmentsList");
    list.textContent = "Chargement des inscriptions…";
    return request("/enrollments", "GET", undefined, true).then(function (data) {
      renderEnrollments(Array.isArray(data.inscriptions) ? data.inscriptions : []);
      setMessage("schoolEnrollmentsMessage", "");
    }).catch(function (error) {
      list.textContent = "";
      setMessage("schoolEnrollmentsMessage", error.message || "Chargement impossible.", "err");
    });
  }

  function refreshAccount() {
    return request("/me", "GET", undefined, true).then(function (data) {
      showAccount(data.autoEcole, data.reference);
    });
  }

  registerTab.addEventListener("click", function () { switchTab("register"); });
  loginTab.addEventListener("click", function () { switchTab("login"); });
  document.querySelectorAll("[data-switch-tab]").forEach(function (button) {
    button.addEventListener("click", function () { switchTab(button.dataset.switchTab); });
  });
  document.querySelector(".portal-tabs").addEventListener("keydown", function (event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    (event.key === "ArrowLeft" ? registerTab : loginTab).focus();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    setMessage("registerMessage", "");
    if (!form.reportValidity()) return;
    if (document.getElementById("schoolPassword").value !== document.getElementById("schoolPasswordConfirm").value) {
      setMessage("registerMessage", "Les deux mots de passe ne correspondent pas.", "err");
      document.getElementById("schoolPasswordConfirm").focus();
      return;
    }
    var payments = Array.prototype.map.call(form.querySelectorAll('input[name="modesPaiement"]:checked'), function (input) { return input.value; });
    if (!payments.length) {
      setMessage("registerMessage", "Sélectionne au moins un mode de paiement.", "err");
      form.querySelector('input[name="modesPaiement"]').focus();
      return;
    }
    var submit = document.getElementById("schoolRegisterSubmit");
    submit.disabled = true;
    submit.textContent = "Transmission du dossier…";
    Promise.all([
      readFile(document.getElementById("schoolApprovalFile"), 2 * 1024 * 1024, true),
      readFile(document.getElementById("schoolLogo"), 512 * 1024, false)
    ]).then(function (files) {
      var body = {
        nom: document.getElementById("schoolName").value,
        nomResponsable: document.getElementById("schoolManager").value,
        telephone: document.getElementById("schoolPhone").value,
        email: document.getElementById("schoolEmail").value,
        password: document.getElementById("schoolPassword").value,
        adresse: document.getElementById("schoolAddress").value,
        regionId: document.getElementById("schoolRegion").value,
        ville: document.getElementById("schoolCity").value,
        mapsUrl: document.getElementById("schoolMaps").value,
        tarif: document.getElementById("schoolTariff").value,
        dureeFormation: document.getElementById("schoolDuration").value,
        documentsNecessaires: document.getElementById("schoolStudentDocs").value,
        categoriesPermis: document.getElementById("schoolCategories").value.split(",").map(function (item) { return item.trim(); }).filter(Boolean),
        horaires: document.getElementById("schoolHours").value,
        modesPaiement: payments,
        paiementEchelonne: document.getElementById("schoolInstallments").value === "oui",
        ninea: document.getElementById("schoolNinea").value,
        rccm: document.getElementById("schoolRccm").value,
        agrementNumero: document.getElementById("schoolApprovalNumber").value,
        agrementDate: document.getElementById("schoolApprovalDate").value,
        agrementAdresse: document.getElementById("schoolApprovalAddress").value,
        agrementFile: files[0],
        logoFile: files[1]
      };
      return request("/register", "POST", body, false);
    }).then(function (data) {
      saveToken(data.token);
      showAccount(data.autoEcole, data.reference, data.message);
    }).catch(function (error) {
      setMessage("registerMessage", error.message || "Transmission impossible. Réessaie.", "err");
    }).finally(function () {
      submit.disabled = false;
      submit.textContent = "Créer mon compte et transmettre le dossier";
    });
  });

  document.getElementById("schoolLoginForm").addEventListener("submit", function (event) {
    event.preventDefault();
    setMessage("loginMessage", "");
    if (!event.currentTarget.reportValidity()) return;
    var button = document.getElementById("schoolLoginSubmit");
    button.disabled = true;
    request("/login", "POST", {
      email: document.getElementById("loginEmail").value,
      password: document.getElementById("loginPassword").value
    }, false).then(function (data) {
      saveToken(data.token);
      showAccount(data.autoEcole, data.reference);
    }).catch(function (error) {
      setMessage("loginMessage", error.message || "Connexion impossible.", "err");
    }).finally(function () { button.disabled = false; });
  });

  document.getElementById("refreshSchoolEnrollments").addEventListener("click", loadEnrollments);

  document.getElementById("schoolLogout").addEventListener("click", function () {
    saveToken("");
    accountPanel.hidden = true;
    switchTab("login");
    document.getElementById("loginEmail").focus();
  });

  token = getToken();
  if (token) {
    refreshAccount().catch(function () {
      saveToken("");
      switchTab("login");
      setMessage("loginMessage", "Ta session a expiré. Connecte-toi de nouveau.", "info");
    });
  } else {
    switchTab("register");
  }
})();
