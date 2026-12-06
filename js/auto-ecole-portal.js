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
        latitude: document.getElementById("schoolLatitude").value,
        longitude: document.getElementById("schoolLongitude").value,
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
