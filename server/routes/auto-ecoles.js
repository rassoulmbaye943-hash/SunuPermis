"use strict";

const crypto = require("crypto");
const express = require("express");
const path = require("path");
const authService = require("../lib/auth-service");
const { authAutoEcole } = require("../middleware/auth-auto-ecole");
const { authUser } = require("../middleware/auth-user");

const REGIONS = [
  ["dakar", "Dakar"],
  ["diourbel", "Diourbel"],
  ["fatick", "Fatick"],
  ["kaffrine", "Kaffrine"],
  ["kaolack", "Kaolack"],
  ["kedougou", "Kédougou"],
  ["kolda", "Kolda"],
  ["louga", "Louga"],
  ["matam", "Matam"],
  ["saint-louis", "Saint-Louis"],
  ["sedhiou", "Sédhiou"],
  ["tambacounda", "Tambacounda"],
  ["thies", "Thiès"],
  ["ziguinchor", "Ziguinchor"],
];
const REGION_BY_ID = new Map(REGIONS);
const PAYMENTS = ["Espèces", "Wave", "Orange Money"];
const MAX_AGREEMENT_BYTES = 2 * 1024 * 1024;
const MAX_LOGO_BYTES = 512 * 1024;

class InputError extends Error {}

function slug(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function text(value, label, min, max, optional) {
  if (optional && (value == null || value === "")) return "";
  if (typeof value !== "string") throw new InputError(label + " est requis.");
  const result = value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (result.length < min || result.length > max)
    throw new InputError(
      label + " doit contenir " + min + " à " + max + " caractères.",
    );
  return result;
}

function email(value) {
  const result = text(value, "Adresse e-mail", 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(result))
    throw new InputError("Adresse e-mail invalide.");
  return result;
}

function password(value) {
  if (typeof value !== "string" || value.length < 8 || value.length > 128) {
    throw new InputError(
      "Le mot de passe doit contenir entre 8 et 128 caractères.",
    );
  }
  return value;
}

function cleanFile(file, kind) {
  if (file == null && kind === "logo") return null;
  if (!file || typeof file !== "object" || typeof file.data !== "string") {
    throw new InputError(
      kind === "agrement"
        ? "La copie de l’agrément est obligatoire."
        : "Logo invalide.",
    );
  }
  const match =
    /^data:(application\/pdf|image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]*={0,2})$/.exec(
      file.data,
    );
  if (!match || (kind === "agrement" && match[1] === "image/webp"))
    throw new InputError(
      "Format de fichier non accepté. Utilise un PDF, JPG ou PNG.",
    );
  const bytes = Buffer.from(match[2], "base64");
  const max = kind === "logo" ? MAX_LOGO_BYTES : MAX_AGREEMENT_BYTES;
  if (!bytes.length || bytes.length > max)
    throw new InputError(
      kind === "logo"
        ? "Le logo doit peser au maximum 512 Ko."
        : "La copie de l’agrément doit peser au maximum 2 Mo.",
    );
  const isPdf = bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  const isPng =
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg =
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const isWebp =
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP";
  const valid =
    (match[1] === "application/pdf" && isPdf) ||
    (match[1] === "image/png" && isPng) ||
    (match[1] === "image/jpeg" && isJpeg) ||
    (match[1] === "image/webp" && isWebp);
  if (!valid)
    throw new InputError(
      "Le contenu du fichier ne correspond pas à son type déclaré.",
    );
  const name =
    path
      .basename(String(file.name || (kind === "logo" ? "logo" : "agrement")))
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/[\\/]/g, "")
      .slice(0, 100) || "document";
  return { name, mimeType: match[1], size: bytes.length, base64: match[2] };
}

function cleanSchool(body, passwordHash, id) {
  const regionId = slug(body.regionId || body.region);
  if (!REGION_BY_ID.has(regionId))
    throw new InputError("Sélectionne une région du Sénégal.");
  const categories = Array.isArray(body.categoriesPermis)
    ? body.categoriesPermis
    : String(body.categoriesPermis || "").split(",");
  const categoriesPermis = categories
    .map((item) => text(String(item || ""), "Catégorie de permis", 1, 24))
    .filter(Boolean)
    .slice(0, 12);
  if (!categoriesPermis.length)
    throw new InputError("Indique au moins une catégorie de permis enseignée.");
  if (!Array.isArray(body.modesPaiement))
    throw new InputError("Indique au moins un mode de paiement.");
  const modesPaiement = Array.from(
    new Set(
      body.modesPaiement
        .map((item) => String(item || "").trim())
        .filter((item) => PAYMENTS.includes(item)),
    ),
  );
  if (!modesPaiement.length)
    throw new InputError(
      "Sélectionne au moins un mode de paiement disponible.",
    );
  const mapsUrl = text(body.mapsUrl, "Lien Google Maps", 12, 500);
  let maps;
  try {
    maps = new URL(mapsUrl);
  } catch (_error) {
    throw new InputError("Lien Google Maps invalide.");
  }
  const mapsHost = maps.hostname.toLowerCase();
  if (
    maps.protocol !== "https:" ||
    !(
      ["maps.app.goo.gl", "maps.google.com", "goo.gl"].includes(mapsHost) ||
      mapsHost === "google.com" ||
      mapsHost.endsWith(".google.com")
    )
  ) {
    throw new InputError("Utilise un lien Google Maps sécurisé (https).");
  }
  const issueDate = text(
    body.agrementDate,
    "Date de délivrance de l’agrément",
    10,
    10,
  );
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(issueDate) ||
    Number.isNaN(Date.parse(issueDate + "T00:00:00Z")) ||
    new Date(issueDate + "T00:00:00Z").toISOString().slice(0, 10) !== issueDate
  ) {
    throw new InputError("Saisis une date de délivrance valide.");
  }
  if (typeof body.paiementEchelonne !== "boolean")
    throw new InputError(
      "Indique si le paiement en plusieurs fois est possible.",
    );
  const phone = text(body.telephone, "Numéro de téléphone", 7, 32);
  if (!/^[+0-9() .-]+$/.test(phone))
    throw new InputError("Numéro de téléphone invalide.");
  const schoolEmail = email(body.email);
  const files = {
    agrement: cleanFile(body.agrementFile, "agrement"),
    logo: cleanFile(body.logoFile, "logo"),
  };
  if (!files.logo) delete files.logo;
  return {
    id,
    email: schoolEmail,
    passwordHash,
    status: "en_attente",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nom: text(body.nom, "Nom de l’auto-école", 2, 120),
    telephone: phone,
    mapsUrl: maps.toString(),
    tarif: text(body.tarif, "Tarif communiqué", 1, 180),
    documentsNecessaires: text(
      body.documentsNecessaires,
      "Documents nécessaires aux apprenants",
      1,
      1200,
    ),
    dureeFormation: text(body.dureeFormation, "Durée de la formation", 1, 120),
    adresse: text(body.adresse, "Adresse physique", 3, 240),
    regionId,
    regionNom: REGION_BY_ID.get(regionId),
    ville: text(body.ville, "Ville ou commune", 2, 120),
    nomResponsable: text(body.nomResponsable, "Nom du responsable", 2, 120),
    categoriesPermis,
    horaires: text(body.horaires, "Horaires de formation", 2, 240),
    modesPaiement,
    paiementEchelonne: body.paiementEchelonne,
    ninea: text(body.ninea, "Numéro NINEA", 3, 40),
    rccm: text(body.rccm, "Numéro RCCM", 0, 60, true),
    agrementNumero: text(body.agrementNumero, "Numéro d’agrément", 2, 80),
    agrementAdresse: text(
      body.agrementAdresse,
      "Adresse figurant sur l’agrément",
      3,
      240,
    ),
    agrementDate: issueDate,
    files,
  };
}

function withoutCredentials(school) {
  const result = Object.assign({}, school);
  delete result.passwordHash;
  delete result.files;
  return result;
}

function publicSchool(school) {
  return {
    id: school.id,
    nom: school.nom,
    telephone: school.telephone,
    mapsUrl: school.mapsUrl,
    tarif: school.tarif,
    documentsNecessaires: school.documentsNecessaires,
    dureeFormation: school.dureeFormation,
    email: school.email,
    adresse: school.adresse,
    regionId: school.regionId,
    regionNom: school.regionNom,
    ville: school.ville,
    nomResponsable: school.nomResponsable,
    categoriesPermis: school.categoriesPermis,
    horaires: school.horaires,
    modesPaiement: school.modesPaiement,
    paiementEchelonne: school.paiementEchelonne,
    logoUrl: "/api/auto-ecoles/" + encodeURIComponent(school.id) + "/logo",
  };
}

function adminSchool(school) {
  const result = withoutCredentials(school);
  result.documents = Object.fromEntries(
    Object.entries(school.files || {}).map(([kind, file]) => [
      kind,
      {
        name: file.name,
        mimeType: file.mimeType,
        size: file.size,
      },
    ]),
  );
  result.logoUrl =
    school.status === "verifiee"
      ? "/api/auto-ecoles/" + encodeURIComponent(school.id) + "/logo"
      : "/api/admin/auto-ecoles/" + encodeURIComponent(school.id) + "/logo";
  return result;
}

function parseTariffXof(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  // Le tarif doit être un montant unique et explicite, sans fourchette ni texte commercial.
  if (!/^(?:\d{1,3}(?:[ .]\d{3})+|\d+)\s*(?:FCFA|XOF)?$/i.test(normalized)) return null;
  const amount = Number(normalized.replace(/[^0-9]/g, ""));
  return Number.isSafeInteger(amount) && amount >= 100 ? amount : null;
}

function createRoutes(repo, authLimiter) {
  const router = express.Router();
  const requireSchool = authAutoEcole(repo);
  const requireLearner = authUser(repo);
  const {
    hashPassword,
    verifyPassword,
    signToken,
    getJwtSecret,
    getTtlSeconds,
  } = authService;
  const limiter = authLimiter || ((_req, _res, next) => next());

  router.get("/", async (req, res) => {
    try {
      const records = await repo.listPublishedAutoEcoles();
      const region = req.query.region ? slug(req.query.region) : "";
      const results = records
        .filter((school) => !region || school.regionId === region)
        .map(publicSchool);
      res.set(
        "Cache-Control",
        "public, max-age=120, stale-while-revalidate=300",
      );
      return res.json({ autoEcoles: results });
    } catch (error) {
      console.error(
        "Lecture du catalogue auto-écoles impossible :",
        error.message,
      );
      return res
        .status(503)
        .json({
          erreur:
            "Le catalogue des auto-écoles est temporairement indisponible.",
        });
    }
  });

  router.post("/register", limiter, async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const schoolEmail = email(body.email);
      const rawPassword = password(body.password);
      if (
        (await repo.findUserByEmail(schoolEmail)) ||
        (await repo.findAdminByEmail(schoolEmail)) ||
        (await repo.findAutoEcoleByEmail(schoolEmail))
      ) {
        return res
          .status(409)
          .json({ erreur: "Un compte existe déjà avec cette adresse e-mail." });
      }
      const id = repo.createId ? repo.createId() : crypto.randomUUID();
      const school = cleanSchool(body, await hashPassword(rawPassword), id);
      const jwtSecret = getJwtSecret();
      const token = signToken(
        { sub: school.id, role: "auto_ecole" },
        jwtSecret,
        getTtlSeconds(),
      );
      await repo.addAutoEcole(school);
      return res.status(201).json({
        token,
        autoEcole: withoutCredentials(school),
        reference: "SP-" + school.id.slice(0, 8).toUpperCase(),
        message:
          "Dossier reçu. Il est en attente de vérification par SunuPermis.",
      });
    } catch (error) {
      if (error instanceof InputError)
        return res.status(400).json({ erreur: error.message });
      if (error && error.code === "23505")
        return res
          .status(409)
          .json({ erreur: "Un compte existe déjà avec cette adresse e-mail." });
      console.error("Inscription auto-école impossible :", error.message);
      return res
        .status(503)
        .json({
          erreur: "Impossible d’enregistrer le dossier pour le moment.",
        });
    }
  });

  router.post("/login", limiter, async (req, res) => {
    try {
      const schoolEmail = email(req.body && req.body.email);
      const rawPassword =
        typeof (req.body && req.body.password) === "string"
          ? req.body.password
          : "";
      const school = await repo.findAutoEcoleByEmail(schoolEmail);
      if (
        !school ||
        !(await verifyPassword(rawPassword, school.passwordHash))
      ) {
        return res
          .status(401)
          .json({ erreur: "Adresse e-mail ou mot de passe incorrect." });
      }
      const token = signToken(
        { sub: school.id, role: "auto_ecole" },
        getJwtSecret(),
        getTtlSeconds(),
      );
      return res.json({
        token,
        autoEcole: withoutCredentials(school),
        reference: "SP-" + school.id.slice(0, 8).toUpperCase(),
      });
    } catch (error) {
      if (error instanceof InputError)
        return res
          .status(401)
          .json({ erreur: "Adresse e-mail ou mot de passe incorrect." });
      console.error("Connexion auto-école impossible :", error.message);
      return res
        .status(503)
        .json({ erreur: "Connexion indisponible pour le moment." });
    }
  });

  router.get("/me", requireSchool, async (req, res) => {
    try {
      const school = await repo.findAutoEcoleById(req.autoEcole.id);
      if (!school)
        return res
          .status(404)
          .json({ erreur: "Compte auto-école introuvable." });
      return res.json({
        autoEcole: withoutCredentials(school),
        reference: "SP-" + school.id.slice(0, 8).toUpperCase(),
      });
    } catch (error) {
      console.error("Lecture du compte auto-école impossible :", error.message);
      return res
        .status(503)
        .json({ erreur: "Compte temporairement indisponible." });
    }
  });

  // Inscriptions payées en attente de décision par cette auto-école.
  // L'identifiant de l'école provient exclusivement du JWT, jamais du client.
  router.get("/enrollments", requireSchool, async (req, res) => {
    if (req.autoEcole.status !== "verifiee") {
      return res.status(403).json({ erreur: "Ton auto-école doit être vérifiée pour gérer les inscriptions." });
    }
    if (typeof repo.listSchoolEnrollments !== "function") {
      return res.status(503).json({ erreur: "La gestion des inscriptions n'est pas encore disponible." });
    }
    try {
      const inscriptions = await repo.listSchoolEnrollments(req.autoEcole.id);
      res.set("Cache-Control", "no-store");
      return res.json({ inscriptions });
    } catch (error) {
      console.error("Lecture des inscriptions de l'auto-école impossible :", error.message);
      return res.status(503).json({ erreur: "Les inscriptions sont temporairement indisponibles." });
    }
  });

  // L'école ne peut décider que pour ses propres inscriptions dont le paiement
  // a été confirmé par le serveur. Un refus déclenche un remboursement à traiter.
  router.patch("/enrollments/:id", requireSchool, async (req, res) => {
    if (req.autoEcole.status !== "verifiee") {
      return res.status(403).json({ erreur: "Ton auto-école doit être vérifiée pour gérer les inscriptions." });
    }
    const decision = req.body && req.body.decision;
    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ erreur: "Décision invalide. Choisis approved ou rejected." });
    }
    let reason = null;
    if (decision === "rejected") {
      reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 500) : "";
      if (reason.length < 5) {
        return res.status(400).json({ erreur: "Indique un motif de refus d'au moins 5 caractères." });
      }
    }
    if (typeof repo.reviewSchoolEnrollment !== "function") {
      return res.status(503).json({ erreur: "La validation des inscriptions n'est pas encore disponible." });
    }
    try {
      const inscription = await repo.reviewSchoolEnrollment(
        req.autoEcole.id,
        req.params.id,
        decision,
        reason
      );
      if (!inscription) {
        return res.status(409).json({
          erreur: "Cette inscription est introuvable, ne dépend pas de ton auto-école ou n'est pas en attente de validation."
        });
      }
      res.set("Cache-Control", "no-store");
      return res.json({
        inscription,
        message: decision === "approved"
          ? "Inscription validée. Les contenus réservés peuvent maintenant être débloqués."
          : "Inscription refusée. Un remboursement doit maintenant être traité et confirmé par le prestataire."
      });
    } catch (error) {
      console.error("Décision sur une inscription impossible :", error.message);
      return res.status(503).json({ erreur: "Impossible d'enregistrer cette décision pour le moment." });
    }
  });

  // Création d'une demande d'inscription. Aucun accès premium n'est accordé ici :
  // le paiement devra être confirmé par le webhook avant validation par l'école.
  router.post("/:id/enrollments", requireLearner, async (req, res) => {
    if (req.user.role !== "user") {
      return res.status(403).json({ erreur: "Seul un compte apprenant peut demander une inscription." });
    }
    if (typeof repo.createEnrollmentRequest !== "function") {
      return res.status(503).json({ erreur: "Les inscriptions en ligne ne sont pas encore activées sur cet environnement." });
    }
    try {
      const school = await repo.findAutoEcoleById(req.params.id);
      if (!school || school.status !== "verifiee") {
        return res.status(404).json({ erreur: "Cette auto-école n'est pas disponible." });
      }
      const amountXof = parseTariffXof(school.tarif);
      if (!amountXof) {
        return res.status(409).json({
          erreur: "Le tarif de cette auto-école doit être un montant unique en FCFA avant de pouvoir commencer une inscription en ligne."
        });
      }
      const learner = await repo.findUserById(req.user.id);
      if (!learner) return res.status(401).json({ erreur: "Session apprenant invalide." });
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const phone = text(body.phone, "Numéro de téléphone", 7, 24);
      if (!/^[+0-9() .-]+$/.test(phone)) {
        return res.status(400).json({ erreur: "Numéro de téléphone invalide." });
      }
      const category = text(body.category, "Catégorie de permis", 1, 24);
      if (!Array.isArray(school.categoriesPermis) || !school.categoriesPermis.includes(category)) {
        return res.status(400).json({ erreur: "Cette catégorie n'est pas proposée par l'auto-école sélectionnée." });
      }
      const enrollment = await repo.createEnrollmentRequest({
        userId: learner.id,
        schoolId: school.id,
        amountXof,
        studentPayload: { phone, category }
      });
      res.set("Cache-Control", "no-store");
      return res.status(enrollment.created ? 201 : 200).json({
        enrollment,
        paymentAvailable: false,
        message: "Ta demande est enregistrée. Le paiement en ligne n'est pas encore activé ; aucun montant n'a été débité et l'accès complet reste verrouillé."
      });
    } catch (error) {
      if (error instanceof InputError) return res.status(400).json({ erreur: error.message });
      if (error.code === "23505") return res.status(409).json({ erreur: "Une inscription active existe déjà pour cette auto-école." });
      console.error("Création de demande d'inscription impossible :", error.message);
      return res.status(503).json({ erreur: "Impossible d'enregistrer la demande pour le moment." });
    }
  });

  router.get("/:id/logo", async (req, res) => {
    try {
      const school = await repo.findAutoEcoleById(req.params.id);
      if (!school || school.status !== "verifiee") return res.sendStatus(404);
      const file = await repo.getAutoEcoleFile(school.id, "logo");
      if (!file) return res.sendStatus(404);
      res.set({
        "Content-Type": file.mimeType,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      });
      return res.send(Buffer.from(file.base64, "base64"));
    } catch (error) {
      console.error("Lecture du logo auto-école impossible :", error.message);
      return res.sendStatus(503);
    }
  });

  return router;
}

module.exports = { createRoutes, REGIONS, publicSchool, adminSchool };
