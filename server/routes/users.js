"use strict";

/**
 * Routes d'authentification et de gestion de compte utilisateur.
 *
 * POST /api/users/register   { name, email, password, objective? }
 * POST /api/users/login      { email, password }
 * POST /api/users/logout     (side client : retourne succès, le token est effacé côté client)
 * GET  /api/me               (Authorization: Bearer <token>)
 * PATCH /api/me              { name?, objective? }
 * POST /api/me/password      { currentPassword, newPassword }
 * DELETE /api/me             { password }
 *
 * Règles de sécurité :
 *  - Le hachage des mots de passe utilise bcrypt (12 tours).
 *  - Les tokens JWT expirent (AUTH_TTL, défaut 7 jours).
 *  - Un utilisateur ne peut jamais s'attribuer le rôle 'admin' à l'inscription.
 *  - Le premier administrateur est créé depuis ADMIN_EMAIL / ADMIN_PASSWORD (.env).
 *  - Rate limiting appliqué sur register / login / password / delete.
 */
const express = require("express");
const crypto = require("crypto");
const authService = require("../lib/auth-service");
const { authUser } = require("../middleware/auth-user");

// Le repository est injecté par le serveur principal pour partager la même instance.
function createRoutes(repo, authLimiter) {
  const router = express.Router();
  const {
    hashPassword,
    verifyPassword,
    signToken,
    getJwtSecret,
    getTtlSeconds,
  } = authService;
  const requireAuth = authUser(repo);

  const DEVICE_COOKIE = (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") ? "__Host-sp_trusted_device" : "sp_trusted_device";
  const digest = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
  function readCookie(req, name) {
    const part = String(req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
    return part ? decodeURIComponent(part.slice(name.length + 1)) : "";
  }
  function writeDeviceCookie(res, value, clear) {
    const secure = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
    res.setHeader("Set-Cookie", DEVICE_COOKIE + "=" + (clear ? "" : encodeURIComponent(value)) +
      "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + (clear ? "0" : "15552000") + (secure ? "; Secure" : ""));
  }
  async function trusted(req, userId) {
    if (!repo.pool) return false;
    const value = readCookie(req, DEVICE_COOKIE);
    if (!value) return false;
    const r = await repo.pool.query("SELECT 1 FROM sp_trusted_devices WHERE user_id=$1 AND token_hash=$2 AND expires_at>now() LIMIT 1", [userId, digest(value)]);
    return r.rowCount > 0;
  }
  async function trustDevice(res, userId) {
    const value = crypto.randomBytes(32).toString("base64url");
    await repo.pool.query("INSERT INTO sp_trusted_devices(user_id,token_hash,expires_at) VALUES($1,$2,now()+interval '180 days')", [userId, digest(value)]);
    writeDeviceCookie(res, value, false);
  }
  async function sendCode(channel, destination, code, purpose) {
    if (channel === "sms") {
      throw new Error("L’envoi des SMS est temporairement suspendu car ce service est payant. Choisis l’e-mail pour recevoir ton code.");
    }
    const brevoKey = String(process.env.BREVO_API_KEY || "").trim();
    if (channel === "sms") {
      const sender = String(process.env.SMS_SENDER || "SunuPermis").trim();
      if (!brevoKey) throw new Error("L’envoi des SMS n’est pas encore configuré. Choisis l’e-mail ou réessaie plus tard.");
      const response = await fetch("https://api.brevo.com/v3/transactionalSMS/send", {
        method: "POST",
        headers: { "api-key": brevoKey, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender,
          recipient: destination,
          content: "SunuPermis : ton code de vérification est " + code + ". Il expire dans 10 minutes. Ne le partage avec personne.",
          type: "transactional",
        }),
      });
      if (!response.ok) throw new Error("L’envoi du SMS a échoué. Vérifie la configuration SMS Brevo puis réessaie.");
      return;
    }

    const email = destination;
    const resendKey = String(process.env.RESEND_API_KEY || "").trim();
    const senderEmail = String(process.env.EMAIL_FROM || "").trim();
    if ((!brevoKey && !resendKey) || !senderEmail) {
      throw new Error("La configuration d’envoi des e-mails est incomplète (BREVO_API_KEY et EMAIL_FROM).");
    }

    const deletion = purpose === "delete";
    const subject = deletion
      ? "Confirmation de suppression — SunuPermis"
      : "Code de connexion — SunuPermis";
    const explanation = deletion
      ? "Ce code confirme la suppression définitive de ton compte."
      : "Ce code permet de valider la connexion depuis ce nouvel appareil.";
    const text = "Ton code de vérification SunuPermis : " + code + "\n\n" +
      explanation + "\nIl expire dans 10 minutes. Si tu n’es pas à l’origine de cette demande, ignore ce message.";
    const html = "<div style=\"font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#17352f\">" +
      "<h2 style=\"color:#176b55\">SunuPermis</h2>" +
      "<p>Ton code de vérification :</p>" +
      "<p style=\"font-size:30px;font-weight:700;letter-spacing:7px;background:#f0f6f3;padding:18px;text-align:center;border-radius:10px\">" + code + "</p>" +
      "<p>" + explanation + "</p><p>Ce code expire dans 10 minutes et ne peut être utilisé qu’une seule fois.</p>" +
      "<p style=\"color:#66736f;font-size:12px\">Si tu n’es pas à l’origine de cette demande, ignore ce message.</p></div>";

    let response;
    if (brevoKey) {
      response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": brevoKey, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender: { name: String(process.env.EMAIL_FROM_NAME || "SunuPermis"), email: senderEmail },
          to: [{ email }],
          subject,
          textContent: text,
          htmlContent: html,
        }),
      });
    } else {
      // Compatibilité temporaire : Resend reste disponible jusqu'à la configuration de Brevo.
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from: senderEmail, to: [email], subject, text, html }),
      });
    }
    if (!response.ok) {
      // Ne jamais journaliser la clé API ni le contenu complet de la réponse fournisseur.
      throw new Error("L’envoi du code par e-mail a échoué. Vérifie la configuration du fournisseur puis réessaie.");
    }
  }
  async function createChallenge(user, purpose, requestedChannel) {
    if (!repo.pool) throw new Error("La vérification nécessite la base PostgreSQL de production.");
    const channel = purpose === "delete" ? "email" : (requestedChannel === "sms" ? "sms" : "email");
    const destination = channel === "sms" ? String(user.phone || "") : user.email;
    if (channel === "sms" && !destination) throw new Error("Aucun numéro de téléphone n’est enregistré sur ce compte. Utilise l’e-mail ou mets à jour ton profil.");
    const id = crypto.randomUUID();
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    await repo.pool.query("UPDATE sp_email_otp_challenges SET consumed_at=now() WHERE user_id=$1 AND purpose=$2 AND consumed_at IS NULL", [user.id, purpose]);
    await repo.pool.query("INSERT INTO sp_email_otp_challenges(id,user_id,purpose,code_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '10 minutes')", [id,user.id,purpose,digest(id+":"+code)]);
    try { await sendCode(channel, destination, code, purpose); }
    catch (error) { await repo.pool.query("DELETE FROM sp_email_otp_challenges WHERE id=$1",[id]); throw error; }
    return { id, channel, destination };
  }
  async function checkChallenge(id, userId, purpose, code) {
    if (!/^\d{6}$/.test(String(code || ""))) return false;
    const client = await repo.pool.connect();
    try {
      await client.query("BEGIN");
      const found = await client.query("SELECT * FROM sp_email_otp_challenges WHERE id=$1 AND user_id=$2 AND purpose=$3 AND consumed_at IS NULL FOR UPDATE", [id,userId,purpose]);
      const row = found.rows[0];
      if (!row || new Date(row.expires_at).getTime() <= Date.now() || row.attempts >= 5) { await client.query("COMMIT"); return false; }
      const valid = digest(id+":"+code) === row.code_hash;
      await client.query("UPDATE sp_email_otp_challenges SET attempts=attempts+1, consumed_at=CASE WHEN $2 OR attempts+1>=5 THEN now() ELSE consumed_at END WHERE id=$1", [id,valid]);
      await client.query("COMMIT");
      return valid;
    } catch (error) { await client.query("ROLLBACK").catch(()=>{}); throw error; }
    finally { client.release(); }
  }

  class InvalidAuthInputError extends Error {}

  // Journalise la vraie cause d'un 503 d'authentification (jamais le mot de passe ni le secret).
  function logAuthFailure(context, error) {
    const code = error && error.code ? ` [${error.code}]` : "";
    console.error(
      `Authentification (${context}) indisponible${code} :`,
      error && error.message ? error.message : error,
    );
  }

  function authUnavailable(res) {
    return res.status(503).json({
      erreur:
        "Service d’authentification indisponible. Vérifie la configuration serveur.",
    });
  }

  /* ---------- Helpers ---------- */
  function publicUser(u) {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      objective: u.objective || "",
      phone: u.phone || "",
      role: u.role || "user",
      createdAt: u.createdAt,
    };
  }

  function issueToken(user, jwtSecret) {
    return signToken(
      { sub: user.id, role: user.role || "user" },
      jwtSecret,
      getTtlSeconds(),
    );
  }

  function requireBody(req, res, next) {
    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({ erreur: "Corps de requête invalide." });
    }
    next();
  }

  function cleanText(value, min, max, field) {
    if (typeof value !== "string")
      throw new InvalidAuthInputError(`${field} requis.`);
    const v = value.trim();
    if (v.length < min)
      throw new InvalidAuthInputError(
        `${field} trop court (${min} caractères minimum).`,
      );
    if (v.length > max)
      throw new InvalidAuthInputError(
        `${field} trop long (${max} caractères maximum).`,
      );
    return v;
  }

  function cleanEmail(value) {
    if (typeof value !== "string")
      throw new InvalidAuthInputError("E-mail requis.");
    const v = value.trim().toLowerCase();
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(v)) throw new InvalidAuthInputError("E-mail invalide.");
    return v;
  }

  function cleanPassword(value) {
    if (typeof value !== "string")
      throw new InvalidAuthInputError("Mot de passe requis.");
    const v = value;
    if (v.length < 8)
      throw new InvalidAuthInputError(
        "Le mot de passe doit contenir au moins 8 caractères.",
      );
    if (v.length > 128)
      throw new InvalidAuthInputError("Mot de passe trop long.");
    // Vérification de complexité : au moins une lettre minuscule, une majuscule et un chiffre
    if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/[0-9]/.test(v)) {
      throw new InvalidAuthInputError(
        "Le mot de passe doit contenir au moins une lettre minuscule, une majuscule et un chiffre.",
      );
    }
    return v;
  }

  function cleanObjective(value) {
    if (value === undefined || value === null) return "";
    return String(value).trim().slice(0, 200);
  }

  function cleanPhone(value) {
    if (typeof value !== "string") throw new InvalidAuthInputError("Numéro de téléphone requis.");
    const digits = value.replace(/\D/g, "");
    const national = digits.startsWith("221") && digits.length === 12 ? digits.slice(3) : digits;
    if (!/^7\d{8}$/.test(national)) {
      throw new InvalidAuthInputError("Numéro invalide. Utilise le format sénégalais +221 suivi de 9 chiffres.");
    }
    return "+221" + national;
  }

  function maskPhone(value) {
    const digits = String(value || "").replace(/\D/g, "");
    return "+221 ••••• " + digits.slice(-2);
  }

  /* ---------- Inscription ---------- */
  router.post("/users/register", authLimiter, requireBody, async (req, res) => {
    try {
      const name = cleanText(req.body.name, 2, 80, "Nom");
      const email = cleanEmail(req.body.email);
      const password = cleanPassword(req.body.password);
      const objective = cleanObjective(req.body.objective);
      const phone = cleanPhone(req.body.phone);

      let jwtSecret;
      try {
        jwtSecret = getJwtSecret();
      } catch (error) {
        logAuthFailure("inscription/JWT_SECRET", error);
        return authUnavailable(res);
      }

      const adminEmail = String(process.env.ADMIN_EMAIL || "")
        .trim()
        .toLowerCase();
      if (adminEmail && email === adminEmail) {
        return res.status(409).json({
          erreur: "Cette adresse e-mail est réservée à l’administrateur.",
        });
      }

      if (await repo.findUserByEmail(email)) {
        return res
          .status(409)
          .json({ erreur: "Un compte existe déjà avec cet e-mail." });
      }
      if (await repo.findAdminByEmail(email)) {
        return res
          .status(409)
          .json({ erreur: "Un compte existe déjà avec cet e-mail." });
      }
      const existingUsers = typeof repo.listUsers === "function" ? await repo.listUsers() : [];
      if (existingUsers.some((entry) => entry.phone === phone)) {
        return res.status(409).json({ erreur: "Ce numéro de téléphone est déjà associé à un compte." });
      }

      const passwordHash = await hashPassword(password);
      const user = {
        id: repo.createId ? repo.createId() : crypto.randomUUID(),
        name,
        email,
        phone,
        objective,
        role: "user",
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      // Génère le jeton avant la persistance afin qu'une configuration JWT invalide
      // ne laisse pas un compte créé alors que l'inscription a échoué côté client.
      const token = issueToken(user, jwtSecret);

      await repo.addUser(user);
      // L’appareil utilisé pour créer le compte est immédiatement reconnu.
      if (repo.pool) await trustDevice(res, user.id);

      return res.status(201).json({
        token,
        user: publicUser(user),
        message: "Compte créé avec succès.",
      });
    } catch (err) {
      if (err instanceof InvalidAuthInputError) {
        return res
          .status(400)
          .json({ erreur: err.message || "Impossible de créer le compte." });
      }
      if (err && err.code === "23505" && err.constraint === "sp_users_email_key") {
        return res.status(409).json({ erreur: "Un compte existe déjà avec cet e-mail." });
      }
      if (err && err.code === "23505" && err.constraint === "sp_users_phone_unique_idx") {
        return res.status(409).json({ erreur: "Ce numéro de téléphone est déjà associé à un compte." });
      }
      logAuthFailure("inscription", err);
      return authUnavailable(res);
    }
  });

  /* ---------- Connexion ---------- */
  router.post("/users/login", authLimiter, requireBody, async (req, res) => {
    try {
      let jwtSecret;
      try {
        jwtSecret = getJwtSecret();
      } catch (error) {
        logAuthFailure("connexion/JWT_SECRET", error);
        return authUnavailable(res);
      }

      const email = cleanEmail(req.body.email);
      const password =
        typeof req.body.password === "string" ? req.body.password : "";

      const user = await repo.findUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res
          .status(401)
          .json({ erreur: "E-mail ou mot de passe incorrect." });
      }

      const ok = await verifyPassword(password, user.passwordHash);
      if (!ok) {
        return res
          .status(401)
          .json({ erreur: "E-mail ou mot de passe incorrect." });
      }

      const tokenUser = Object.assign({}, user, { role: user.role || "user" });
      if (!(await trusted(req, user.id))) {
        const channel = req.body.channel === "sms" ? "sms" : "email";
        if (channel === "sms") {
          return res.status(503).json({ erreur: "L’envoi des SMS est temporairement suspendu car ce service est payant. Choisis l’e-mail pour recevoir ton code." });
        }
        if (channel === "sms" && !tokenUser.phone) {
          return res.status(400).json({ erreur: "Aucun numéro de téléphone n’est enregistré sur ce compte. Choisis l’e-mail ou mets à jour ton profil." });
        }
        if (channel === "sms" && !String(process.env.BREVO_API_KEY || "").trim()) {
          return res.status(503).json({ erreur: "L’envoi des SMS n’est pas encore configuré. Choisis l’e-mail pour recevoir ton code." });
        }
        const challenge = await createChallenge(tokenUser, "login", channel);
        const maskedDestination = channel === "sms"
          ? maskPhone(challenge.destination)
          : email.replace(/^(.).+(@.+)$/, "$1••••$2");
        return res.status(200).json({
          requiresOtp: true,
          challengeId: challenge.id,
          channel: challenge.channel,
          maskedDestination,
          message: "Un code de vérification a été envoyé par " + (channel === "sms" ? "SMS." : "e-mail."),
        });
      }
      return res.status(200).json({ token: issueToken(tokenUser, jwtSecret), user: publicUser(tokenUser), message: "Connexion réussie sur cet appareil reconnu." });
    } catch (err) {
      if (err instanceof InvalidAuthInputError) {
        return res
          .status(401)
          .json({ erreur: "E-mail ou mot de passe incorrect." });
      }
      if (req.body.channel === "sms") {
        logAuthFailure("connexion/SMS", err);
        return res.status(503).json({ erreur: "Le SMS n’a pas pu être envoyé. Vérifie la disponibilité du service SMS Brevo au Sénégal ou choisis l’e-mail." });
      }
      logAuthFailure("connexion", err);
      return authUnavailable(res);
    }
  });


  router.post("/users/login/verify", authLimiter, requireBody, async (req,res) => {
    try {
      const id = String(req.body.challengeId || "");
      const found = await repo.pool.query("SELECT user_id FROM sp_email_otp_challenges WHERE id=$1 AND purpose='login' AND consumed_at IS NULL", [id]);
      const userId = found.rows[0] && found.rows[0].user_id;
      if (!userId || !(await checkChallenge(id,userId,"login",String(req.body.code || "")))) return res.status(400).json({erreur:"Code incorrect ou expiré."});
      const user = await repo.findUserById(userId);
      if (!user) return res.status(401).json({erreur:"Compte introuvable."});
      await trustDevice(res,user.id);
      const tokenUser = Object.assign({},user,{role:user.role || "user"});
      return res.json({token:issueToken(tokenUser,getJwtSecret()),user:publicUser(tokenUser),message:"Appareil reconnu. Connexion réussie."});
    } catch(error) { logAuthFailure("validation OTP connexion",error); return res.status(503).json({erreur:error.message || "Service indisponible."}); }
  });

  /* ---------- Déconnexion ---------- */
  router.post("/users/logout", (_req, res) => {
    return res.status(200).json({ message: "Déconnecté avec succès." });
  });

  /* ---------- Profil (authentifié) ---------- */
  router.get("/me", requireAuth, async (req, res) => {
    try {
      const user = await repo.findUserById(req.user.id);
      if (!user) {
        return res.status(401).json({ erreur: "Compte introuvable." });
      }
      return res.status(200).json({ user: publicUser(user) });
    } catch (err) {
      return res
        .status(503)
        .json({ erreur: "Impossible de lire le profil pour le moment." });
    }
  });

  // État d'accès de l'apprenant : seul un paiement confirmé puis accepté
  // par l'auto-école ouvre l'accès complet.
  router.get("/me/entitlements", requireAuth, async (req, res) => {
    if (typeof repo.getUserEntitlements !== "function") {
      return res.status(503).json({ erreur: "Les droits d'accès ne sont pas encore disponibles." });
    }
    try {
      const access = await repo.getUserEntitlements(req.user.id);
      res.set("Cache-Control", "no-store");
      return res.status(200).json(access);
    } catch (error) {
      console.error("Lecture des droits d'accès impossible :", error.message);
      return res.status(503).json({ erreur: "Impossible de vérifier les droits d'accès pour le moment." });
    }
  });

  router.patch("/me", requireAuth, requireBody, async (req, res) => {
    try {
      const user = await repo.findUserById(req.user.id);
      if (!user) {
        return res.status(401).json({ erreur: "Compte introuvable." });
      }
      const changes = {};
      if (req.body.name !== undefined)
        changes.name = cleanText(req.body.name, 2, 80, "Nom");
      if (req.body.objective !== undefined)
        changes.objective = cleanObjective(req.body.objective);
      if (req.body.phone !== undefined && String(req.body.phone || "").trim()) {
        changes.phone = cleanPhone(req.body.phone);
        const existingUsers = typeof repo.listUsers === "function" ? await repo.listUsers() : [];
        if (existingUsers.some((entry) => entry.id !== user.id && entry.phone === changes.phone)) {
          return res.status(409).json({ erreur: "Ce numéro de téléphone est déjà associé à un compte." });
        }
      }
      const updated = await repo.updateUser(user.id, changes);
      return res
        .status(200)
        .json({ user: publicUser(updated), message: "Profil mis à jour." });
    } catch (err) {
      if (err && err.code === "23505" && err.constraint === "sp_users_phone_unique_idx") {
        return res.status(409).json({ erreur: "Ce numéro de téléphone est déjà associé à un compte." });
      }
      return res.status(400).json({
        erreur: err.message || "Impossible de mettre à jour le profil.",
      });
    }
  });

  router.post(
    "/me/password",
    requireAuth,
    authLimiter,
    requireBody,
    async (req, res) => {
      try {
        const user = await repo.findUserById(req.user.id);
        if (!user || !user.passwordHash) {
          return res.status(401).json({ erreur: "Compte introuvable." });
        }
        const current =
          typeof req.body.currentPassword === "string"
            ? req.body.currentPassword
            : "";
        if (!(await verifyPassword(current, user.passwordHash))) {
          return res
            .status(403)
            .json({ erreur: "Mot de passe actuel incorrect." });
        }
        const newPassword = cleanPassword(req.body.newPassword);
        user.passwordHash = await hashPassword(newPassword);
        await repo.updateUser(user.id, { passwordHash: user.passwordHash });

        // Après un changement de mot de passe, tous les appareils reconnus
        // devront valider un nouveau code e-mail à leur prochaine connexion.
        if (repo.pool) {
          await repo.pool.query("DELETE FROM sp_trusted_devices WHERE user_id=$1", [user.id]);
          writeDeviceCookie(res, "", true);
        }
        return res.status(200).json({
          message: "Mot de passe modifié. Les appareils devront être vérifiés à leur prochaine connexion.",
        });
      } catch (err) {
        return res.status(400).json({
          erreur: err.message || "Impossible de modifier le mot de passe.",
        });
      }
    },
  );


  router.post("/me/delete/request", requireAuth, authLimiter, requireBody, async (req,res) => {
    try {
      const user = await repo.findUserById(req.user.id);
      const password = typeof req.body.password === "string" ? req.body.password : "";
      if (!user || !user.passwordHash || !(await verifyPassword(password,user.passwordHash))) return res.status(403).json({erreur:"Mot de passe incorrect."});
      const challengeId = await createChallenge(user,"delete");
      return res.json({challengeId,message:"Un code de confirmation a été envoyé par e-mail."});
    } catch(error) { logAuthFailure("demande OTP suppression",error); return res.status(503).json({erreur:error.message || "Impossible d’envoyer le code."}); }
  });

  router.post("/me/delete/confirm", requireAuth, authLimiter, requireBody, async (req,res) => {
    try {
      const id = String(req.body.challengeId || "");
      if (!(await checkChallenge(id,req.user.id,"delete",String(req.body.code || "")))) return res.status(400).json({erreur:"Code incorrect ou expiré. Le compte n’a pas été supprimé."});
      await repo.pool.query("DELETE FROM sp_trusted_devices WHERE user_id=$1",[req.user.id]);
      await repo.pool.query("DELETE FROM sp_email_otp_challenges WHERE user_id=$1",[req.user.id]);
      await repo.removeUser(req.user.id);
      writeDeviceCookie(res,"",true);
      return res.json({message:"Compte supprimé définitivement."});
    } catch(error) { logAuthFailure("confirmation suppression",error); return res.status(500).json({erreur:"Impossible de supprimer le compte pour le moment."}); }
  });

  router.delete("/me", requireAuth, (_req,res) => res.status(403).json({erreur:"La suppression exige un code envoyé par e-mail."}));

  return router;
}

module.exports = { createRoutes };
