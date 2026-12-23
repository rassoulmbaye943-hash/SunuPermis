'use strict';

const { Pool } = require('pg');
const { createId, mergeProgressObjects } = require('./repository');

function normalizeConnectionString(connectionString) {
  try {
    const url = new URL(connectionString);
    const sslmode = url.searchParams.get('sslmode');
    if (sslmode && ['prefer', 'require', 'verify-ca'].includes(sslmode.toLowerCase())) {
      url.searchParams.set('sslmode', 'verify-full');
    }
    return url.toString();
  } catch {
    return connectionString;
  }
}

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    objective: row.objective || '',
    role: row.role || 'user',
    passwordHash: row.password_hash,
    createdAt: new Date(row.created_at).toISOString()
  };
}

function mapAdmin(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: 'admin',
    passwordHash: row.password_hash,
    createdAt: new Date(row.created_at).toISOString()
  };
}

function mapAutoEcole(row) {
  if (!row) return null;
  const payload = row.payload && typeof row.payload === 'object' ? row.payload : {};
  return Object.assign({}, payload, {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    status: row.status,
    files: row.files || payload.files || {},
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString()
  });
}

class PostgresRepository {
  constructor(connectionString) {
    if (!connectionString) throw new Error('DATABASE_URL est requis pour le repository Postgres.');
    this.pool = new Pool({
      connectionString: normalizeConnectionString(connectionString),
      max: process.env.VERCEL ? 1 : 4,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      keepAlive: true
    });
    this.pool.on('error', (error) => console.error('Erreur de pool Postgres :', error.message));
    this.ready = this.pool.query(
      `SELECT to_regclass('public.sp_users') IS NOT NULL AS users,
              to_regclass('public.sp_admins') IS NOT NULL AS admins,
              to_regclass('public.sp_progress') IS NOT NULL AS progress,
              to_regclass('public.sp_questions') IS NOT NULL AS questions,
              to_regclass('public.sp_inscriptions') IS NOT NULL AS inscriptions,
              to_regclass('public.sp_messages') IS NOT NULL AS messages,
              to_regclass('public.sp_auto_ecoles') IS NOT NULL AS auto_ecoles,
              to_regclass('public.sp_auto_ecole_files') IS NOT NULL AS auto_ecole_files,
              to_regclass('public.sp_email_otp_challenges') IS NOT NULL AS email_otp_challenges,
              to_regclass('public.sp_trusted_devices') IS NOT NULL AS trusted_devices`
    ).then(({ rows }) => {
      if (!rows[0] || Object.values(rows[0]).some((exists) => !exists)) {
        throw new Error('Schéma Postgres absent ou incomplet. Exécute npm run db:migrate avant de démarrer l’API.');
      }
      return this;
    });
  }

  createId() { return createId(); }

  async findUserByEmail(email) {
    if (!email) return undefined;
    const result = await this.pool.query('SELECT * FROM sp_users WHERE email = lower($1) LIMIT 1', [String(email).trim()]);
    return mapUser(result.rows[0]) || undefined;
  }

  async findUserById(id) {
    const result = await this.pool.query('SELECT * FROM sp_users WHERE id = $1 LIMIT 1', [id]);
    return mapUser(result.rows[0]) || undefined;
  }

  async listUsers() {
    const result = await this.pool.query('SELECT * FROM sp_users ORDER BY created_at DESC');
    return result.rows.map(mapUser);
  }

  async addUser(user) {
    const result = await this.pool.query(
      `INSERT INTO sp_users (id, name, email, phone, objective, role, password_hash, created_at)
       VALUES ($1, $2, lower($3), $4, $5, $6, $7, $8) RETURNING *`,
      [user.id || createId(), user.name, user.email, user.phone || null, user.objective || '', user.role || 'user', user.passwordHash, user.createdAt || new Date().toISOString()]
    );
    return mapUser(result.rows[0]);
  }

  async updateUser(id, changes) {
    const current = await this.findUserById(id);
    if (!current) return null;
    const updated = Object.assign({}, current, changes);
    const result = await this.pool.query(
      `UPDATE sp_users SET name = $2, email = lower($3), phone = $4, objective = $5, role = $6,
       password_hash = $7 WHERE id = $1 RETURNING *`,
      [id, updated.name, updated.email, updated.phone || null, updated.objective || '', updated.role || 'user', updated.passwordHash]
    );
    return mapUser(result.rows[0]);
  }

  async removeUser(id) {
    const result = await this.pool.query('DELETE FROM sp_users WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  async findAdminByEmail(email) {
    if (!email) return undefined;
    const result = await this.pool.query('SELECT * FROM sp_admins WHERE email = lower($1) LIMIT 1', [String(email).trim()]);
    return mapAdmin(result.rows[0]) || undefined;
  }

  async findAdminById(id) {
    const result = await this.pool.query('SELECT * FROM sp_admins WHERE id = $1 LIMIT 1', [id]);
    return mapAdmin(result.rows[0]) || undefined;
  }

  async addAdmin(admin) {
    const result = await this.pool.query(
      `INSERT INTO sp_admins (id, name, email, password_hash, created_at)
       VALUES ($1, $2, lower($3), $4, $5) RETURNING *`,
      [admin.id || createId(), admin.name || 'Administrateur', admin.email, admin.passwordHash, admin.createdAt || new Date().toISOString()]
    );
    return mapAdmin(result.rows[0]);
  }

  async findAutoEcoleByEmail(email) {
    if (!email) return undefined;
    const result = await this.pool.query('SELECT * FROM sp_auto_ecoles WHERE email = lower($1) LIMIT 1', [String(email).trim()]);
    return mapAutoEcole(result.rows[0]) || undefined;
  }

  async findAutoEcoleById(id) {
    const result = await this.pool.query('SELECT * FROM sp_auto_ecoles WHERE id = $1 LIMIT 1', [id]);
    return mapAutoEcole(result.rows[0]) || undefined;
  }

  async listAutoEcoles(status) {
    const result = await this.pool.query(
      `SELECT e.*,
         COALESCE((SELECT jsonb_object_agg(kind, jsonb_build_object('name', file_name, 'mimeType', mime_type, 'size', size_bytes))
                   FROM sp_auto_ecole_files WHERE school_id = e.id), '{}'::jsonb) AS files
       FROM sp_auto_ecoles e WHERE ($1::text IS NULL OR e.status = $1)
       ORDER BY e.created_at DESC`, [status || null]
    );
    return result.rows.map(mapAutoEcole);
  }

  async listPublishedAutoEcoles() {
    return this.listAutoEcoles('verifiee');
  }

  async addAutoEcole(school) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const payload = Object.assign({}, school);
      delete payload.passwordHash;
      delete payload.status;
      delete payload.createdAt;
      delete payload.updatedAt;
      delete payload.files;
      await client.query(
        `INSERT INTO sp_auto_ecoles (id, email, password_hash, status, payload, created_at, updated_at)
         VALUES ($1, lower($2), $3, $4, $5::jsonb, $6, $6)`,
        [school.id, school.email, school.passwordHash, school.status, JSON.stringify(payload), school.createdAt]
      );
      for (const [kind, file] of Object.entries(school.files || {})) {
        await client.query(
          `INSERT INTO sp_auto_ecole_files (school_id, kind, file_name, mime_type, size_bytes, content)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [school.id, kind, file.name, file.mimeType, file.size, Buffer.from(file.base64, 'base64')]
        );
      }
      await client.query('COMMIT');
      return school;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async updateAutoEcole(id, changes) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const found = await client.query('SELECT * FROM sp_auto_ecoles WHERE id = $1 FOR UPDATE', [id]);
      if (!found.rows[0]) {
        await client.query('COMMIT');
        return null;
      }
      const current = mapAutoEcole(found.rows[0]);
      const updated = Object.assign({}, current, changes, { updatedAt: new Date().toISOString() });
      const payload = Object.assign({}, updated);
      delete payload.passwordHash;
      delete payload.status;
      delete payload.createdAt;
      delete payload.updatedAt;
      const result = await client.query(
        `UPDATE sp_auto_ecoles SET status = $2, payload = $3::jsonb, updated_at = $4
         WHERE id = $1 RETURNING *`,
        [id, updated.status, JSON.stringify(payload), updated.updatedAt]
      );
      await client.query('COMMIT');
      return mapAutoEcole(result.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async createEnrollmentRequest({ userId, schoolId, amountXof, studentPayload }) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      // Sérialise les créations simultanées pour le même couple apprenant/école.
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))",
        [userId, schoolId]
      );
      const existing = await client.query(
        `SELECT id, status, amount_xof, platform_commission_xof, school_share_xof, created_at
         FROM sp_enrollments
         WHERE user_id = $1 AND school_id = $2
           AND status IN ('pending_payment', 'pending_validation', 'approved')
         ORDER BY created_at DESC LIMIT 1`,
        [userId, schoolId]
      );
      if (existing.rows[0]) {
        await client.query("COMMIT");
        const row = existing.rows[0];
        return {
          id: row.id, status: row.status, amountXof: Number(row.amount_xof),
          platformCommissionXof: Number(row.platform_commission_xof),
          schoolShareXof: Number(row.school_share_xof), createdAt: row.created_at,
          created: false
        };
      }
      const commission = Math.floor((amountXof * 500) / 10000);
      const schoolShare = amountXof - commission;
      const id = createId();
      const inserted = await client.query(
        `INSERT INTO sp_enrollments
          (id, user_id, school_id, status, amount_xof, platform_commission_bps,
           platform_commission_xof, school_share_xof, student_payload)
         VALUES ($1, $2, $3, 'pending_payment', $4, 500, $5, $6, $7::jsonb)
         RETURNING id, status, amount_xof, platform_commission_xof,
                   school_share_xof, created_at`,
        [id, userId, schoolId, amountXof, commission, schoolShare, JSON.stringify(studentPayload || {})]
      );
      await client.query("COMMIT");
      const row = inserted.rows[0];
      return {
        id: row.id, status: row.status, amountXof: Number(row.amount_xof),
        platformCommissionXof: Number(row.platform_commission_xof),
        schoolShareXof: Number(row.school_share_xof), createdAt: row.created_at,
        created: true
      };
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async getUserEntitlements(userId) {
    let result;
    try {
      result = await this.pool.query(
        `SELECT e.id, e.school_id, e.status, e.amount_xof,
                e.platform_commission_bps, e.platform_commission_xof,
                e.school_share_xof, e.paid_at, e.reviewed_at,
                s.payload->>'nom' AS school_name,
                EXISTS (
                  SELECT 1
                  FROM sp_payment_transactions t
                  WHERE t.enrollment_id = e.id AND t.status = 'successful'
                ) AS payment_confirmed
         FROM sp_enrollments e
         JOIN sp_auto_ecoles s ON s.id = e.school_id
         WHERE e.user_id = $1
         ORDER BY CASE WHEN e.status = 'approved' THEN 0
                       WHEN e.status IN ('pending_validation', 'pending_payment', 'refund_pending') THEN 1
                       ELSE 2 END,
                  e.created_at DESC
         LIMIT 1`,
        [userId]
      );
    } catch (error) {
      // Le déploiement peut précéder la migration marketplace. Dans ce cas,
      // laisser les comptes utiliser uniquement le quota gratuit. Ne jamais
      // accorder un accès complet tant que la table d'inscriptions n'existe pas.
      if (error && error.code === '42P01') {
        if (!this._missingEnrollmentTableWarned) {
          console.warn('Schéma marketplace incomplet : accès complet désactivé jusqu’à la migration des tables de paiement et d’inscription.');
          this._missingEnrollmentTableWarned = true;
        }
        return { fullAccess: false, enrollment: null };
      }
      throw error;
    }
    const row = result.rows[0];
    if (!row) {
      return { fullAccess: false, enrollment: null };
    }
    return {
      fullAccess: row.status === "approved" && Boolean(row.paid_at) && row.payment_confirmed === true,
      enrollment: {
        id: row.id,
        schoolId: row.school_id,
        schoolName: row.school_name || "Auto-école partenaire",
        status: row.status,
        amountXof: Number(row.amount_xof),
        platformCommissionBps: row.platform_commission_bps,
        platformCommissionXof: Number(row.platform_commission_xof),
        schoolShareXof: Number(row.school_share_xof),
        paidAt: row.paid_at,
        reviewedAt: row.reviewed_at
      }
    };
  }

  async listSchoolEnrollments(schoolId) {
    const result = await this.pool.query(
      `SELECT e.id, e.status, e.amount_xof, e.platform_commission_bps,
              e.platform_commission_xof, e.school_share_xof, e.student_payload,
              e.rejection_reason, e.created_at, e.paid_at, e.reviewed_at,
              u.name AS student_name, u.email AS student_email,
              t.status AS payment_status, t.tx_ref
       FROM sp_enrollments e
       JOIN sp_users u ON u.id = e.user_id
       LEFT JOIN LATERAL (
         SELECT status, tx_ref
         FROM sp_payment_transactions
         WHERE enrollment_id = e.id
         ORDER BY created_at DESC
         LIMIT 1
       ) t ON true
       WHERE e.school_id = $1
       ORDER BY e.created_at DESC
       LIMIT 250`,
      [schoolId]
    );
    return result.rows.map((row) => ({
      id: row.id,
      status: row.status,
      amountXof: Number(row.amount_xof),
      platformCommissionBps: row.platform_commission_bps,
      platformCommissionXof: Number(row.platform_commission_xof),
      schoolShareXof: Number(row.school_share_xof),
      student: {
        name: row.student_name,
        email: row.student_email,
        details: row.student_payload || {}
      },
      payment: {
        status: row.payment_status || "unknown",
        reference: row.tx_ref || null
      },
      rejectionReason: row.rejection_reason || null,
      createdAt: row.created_at,
      paidAt: row.paid_at,
      reviewedAt: row.reviewed_at
    }));
  }

  async reviewSchoolEnrollment(schoolId, enrollmentId, decision, reason) {
    if (!["approved", "rejected"].includes(decision)) {
      throw new Error("Décision d'inscription invalide.");
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const found = await client.query(
        `SELECT e.id, e.status
         FROM sp_enrollments e
         WHERE e.id = $1 AND e.school_id = $2
         FOR UPDATE`,
        [enrollmentId, schoolId]
      );
      if (!found.rows[0] || found.rows[0].status !== "pending_validation") {
        await client.query("ROLLBACK");
        return null;
      }
      const nextStatus = decision === "approved" ? "approved" : "refund_pending";
      const updated = await client.query(
        `UPDATE sp_enrollments
         SET status = $3, rejection_reason = $4,
             reviewed_at = now(), updated_at = now()
         WHERE id = $1 AND school_id = $2
         RETURNING id, status, amount_xof, platform_commission_bps,
                   platform_commission_xof, school_share_xof,
                   rejection_reason, created_at, paid_at, reviewed_at`,
        [enrollmentId, schoolId, nextStatus, decision === "rejected" ? reason : null]
      );
      await client.query("COMMIT");
      const row = updated.rows[0];
      return {
        id: row.id,
        status: row.status,
        amountXof: Number(row.amount_xof),
        platformCommissionBps: row.platform_commission_bps,
        platformCommissionXof: Number(row.platform_commission_xof),
        schoolShareXof: Number(row.school_share_xof),
        rejectionReason: row.rejection_reason || null,
        createdAt: row.created_at,
        paidAt: row.paid_at,
        reviewedAt: row.reviewed_at
      };
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async getAutoEcoleFile(id, kind) {
    const result = await this.pool.query(
      `SELECT file_name AS name, mime_type AS "mimeType", size_bytes AS size, content
       FROM sp_auto_ecole_files WHERE school_id = $1 AND kind = $2 LIMIT 1`, [id, kind]
    );
    if (!result.rows[0]) return null;
    return Object.assign({}, result.rows[0], { base64: result.rows[0].content.toString('base64') });
  }

  async getProgress(userId) {
    const result = await this.pool.query('SELECT payload FROM sp_progress WHERE user_id = $1', [userId]);
    return result.rows[0] ? result.rows[0].payload : undefined;
  }

  async setProgress(userId, progress) {
    const result = await this.pool.query(
      `INSERT INTO sp_progress (user_id, payload, updated_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = now()
       RETURNING payload`,
      [userId, JSON.stringify(progress || {})]
    );
    return result.rows[0].payload;
  }

  async mergeProgress(userId, incoming) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO sp_progress (user_id, payload) VALUES ($1, '{}'::jsonb)
         ON CONFLICT (user_id) DO NOTHING`, [userId]
      );
      const current = await client.query('SELECT payload FROM sp_progress WHERE user_id = $1 FOR UPDATE', [userId]);
      const merged = mergeProgressObjects(current.rows[0]?.payload || {}, incoming);
      await client.query('UPDATE sp_progress SET payload = $2::jsonb, updated_at = now() WHERE user_id = $1', [userId, JSON.stringify(merged)]);
      await client.query('COMMIT');
      return merged;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteProgress(userId) {
    await this.pool.query('DELETE FROM sp_progress WHERE user_id = $1', [userId]);
  }

  async listQuestions() {
    const result = await this.pool.query('SELECT payload FROM sp_questions ORDER BY created_at DESC');
    return result.rows.map((row) => row.payload);
  }

  async addQuestion(question) {
    await this.pool.query(
      'INSERT INTO sp_questions (id, payload, created_at) VALUES ($1, $2::jsonb, $3)',
      [question.id, JSON.stringify(question), question.createdAt || new Date().toISOString()]
    );
    return question;
  }

  async removeQuestion(id) {
    const result = await this.pool.query('DELETE FROM sp_questions WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  async addInscription(inscription) {
    await this.pool.query(
      'INSERT INTO sp_inscriptions (id, status, date_inscription, payload) VALUES ($1, $2, $3, $4::jsonb)',
      [inscription.id, inscription.statut || 'en attente', inscription.dateInscription || new Date().toISOString(), JSON.stringify(inscription)]
    );
    return inscription;
  }

  async listInscriptions(status) {
    const result = await this.pool.query(
      `SELECT payload FROM sp_inscriptions WHERE ($1::text IS NULL OR status = $1)
       ORDER BY date_inscription DESC`, [status || null]
    );
    return result.rows.map((row) => row.payload);
  }

  async updateInscription(id, changes) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const found = await client.query('SELECT payload FROM sp_inscriptions WHERE id = $1 FOR UPDATE', [id]);
      if (!found.rows[0]) {
        await client.query('COMMIT');
        return null;
      }
      const updated = Object.assign({}, found.rows[0].payload, changes);
      const result = await client.query(
        `UPDATE sp_inscriptions SET status = $2, payload = $3::jsonb WHERE id = $1 RETURNING payload`,
        [id, updated.statut || 'en attente', JSON.stringify(updated)]
      );
      await client.query('COMMIT');
      return result.rows[0]?.payload || null;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async addMessage(message) {
    await this.pool.query(
      'INSERT INTO sp_messages (id, date_envoi, payload) VALUES ($1, $2, $3::jsonb)',
      [message.id, message.dateEnvoi || new Date().toISOString(), JSON.stringify(message)]
    );
    return message;
  }

  async listMessages() {
    const result = await this.pool.query('SELECT payload FROM sp_messages ORDER BY date_envoi DESC');
    return result.rows.map((row) => row.payload);
  }

  async getCounts() {
    const result = await this.pool.query(
      `SELECT (SELECT count(*) FROM sp_users)::int AS users,
              (SELECT count(*) FROM sp_questions)::int AS questions`
    );
    return result.rows[0];
  }

  async getAdminStats() {
    const result = await this.pool.query(
      `SELECT
        (SELECT count(*) FROM sp_users)::int AS users,
        (SELECT count(*) FROM (
          SELECT email FROM sp_users WHERE role = 'admin'
          UNION SELECT email FROM sp_admins
        ) AS admin_accounts)::int AS admins,
        (SELECT count(*) FROM sp_questions)::int AS custom_questions,
        (SELECT count(*) FROM sp_inscriptions)::int AS inscriptions,
        (SELECT count(*) FROM sp_messages)::int AS messages,
        COALESCE((SELECT sum(jsonb_array_length(CASE WHEN jsonb_typeof(payload->'quizScores') = 'array' THEN payload->'quizScores' ELSE '[]'::jsonb END)) FROM sp_progress), 0)::int AS quizzes_taken,
        COALESCE((SELECT sum(jsonb_array_length(CASE WHEN jsonb_typeof(payload->'examResults') = 'array' THEN payload->'examResults' ELSE '[]'::jsonb END)) FROM sp_progress), 0)::int AS exams_taken`
    );
    return result.rows[0];
  }

  async close() {
    await this.pool.end();
  }
}

module.exports = { PostgresRepository, normalizeConnectionString };
