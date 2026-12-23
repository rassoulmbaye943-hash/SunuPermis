CREATE TABLE IF NOT EXISTS sp_users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  objective TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sp_admins (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Administrateur',
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sp_progress (
  user_id UUID PRIMARY KEY REFERENCES sp_users(id) ON DELETE CASCADE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sp_questions (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sp_inscriptions (
  id UUID PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'en attente',
  date_inscription TIMESTAMPTZ NOT NULL DEFAULT now(),
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS sp_messages (
  id UUID PRIMARY KEY,
  date_envoi TIMESTAMPTZ NOT NULL DEFAULT now(),
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS sp_auto_ecoles (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'en_attente' CHECK (status IN ('en_attente', 'verifiee', 'rejetee')),
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sp_auto_ecole_files (
  school_id UUID NOT NULL REFERENCES sp_auto_ecoles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('agrement', 'logo')),
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  content BYTEA NOT NULL,
  PRIMARY KEY (school_id, kind)
);

ALTER TABLE sp_users ADD COLUMN IF NOT EXISTS phone TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS sp_users_phone_unique_idx
  ON sp_users(phone) WHERE phone IS NOT NULL AND phone <> '';

CREATE INDEX IF NOT EXISTS sp_users_role_idx ON sp_users(role);
CREATE INDEX IF NOT EXISTS sp_inscriptions_status_date_idx ON sp_inscriptions(status, date_inscription DESC);
CREATE INDEX IF NOT EXISTS sp_messages_date_idx ON sp_messages(date_envoi DESC);
CREATE INDEX IF NOT EXISTS sp_questions_created_idx ON sp_questions(created_at DESC);
CREATE INDEX IF NOT EXISTS sp_auto_ecoles_status_created_idx ON sp_auto_ecoles(status, created_at DESC);

-- Codes temporaires de vérification par e-mail (jamais stockés en clair).
CREATE TABLE IF NOT EXISTS sp_email_otp_challenges (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES sp_users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('login', 'delete')),
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sp_email_otp_user_purpose_idx
  ON sp_email_otp_challenges(user_id, purpose, created_at DESC);

-- Appareils reconnus : seul le hash du jeton HttpOnly est conservé.
CREATE TABLE IF NOT EXISTS sp_trusted_devices (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES sp_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sp_trusted_devices_user_idx
  ON sp_trusted_devices(user_id, expires_at);


-- Marketplace auto-écoles : paiements, commission plateforme et validation des inscriptions.
-- Les montants sont stockés en XOF entiers. Aucun numéro de compte bancaire ni secret
-- de prestataire n'est conservé dans ces tables : seul l'identifiant de sous-compte externe l'est.
CREATE TABLE IF NOT EXISTS sp_auto_ecole_payment_accounts (
  school_id UUID PRIMARY KEY REFERENCES sp_auto_ecoles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('flutterwave')),
  provider_subaccount_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sp_enrollments (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES sp_users(id) ON DELETE RESTRICT,
  school_id UUID NOT NULL REFERENCES sp_auto_ecoles(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'pending_validation', 'approved', 'rejected', 'refund_pending', 'refunded')),
  amount_xof BIGINT NOT NULL CHECK (amount_xof > 0),
  platform_commission_bps SMALLINT NOT NULL DEFAULT 500
    CHECK (platform_commission_bps >= 0 AND platform_commission_bps <= 3000),
  platform_commission_xof BIGINT NOT NULL CHECK (platform_commission_xof >= 0),
  school_share_xof BIGINT NOT NULL CHECK (school_share_xof >= 0),
  student_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sp_enrollments_user_status_idx
  ON sp_enrollments(user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS sp_enrollments_school_status_idx
  ON sp_enrollments(school_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS sp_payment_transactions (
  id UUID PRIMARY KEY,
  enrollment_id UUID NOT NULL REFERENCES sp_enrollments(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL CHECK (provider IN ('flutterwave')),
  tx_ref TEXT NOT NULL UNIQUE,
  provider_transaction_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'successful', 'failed', 'cancelled', 'refunded')),
  amount_xof BIGINT NOT NULL CHECK (amount_xof > 0),
  currency CHAR(3) NOT NULL DEFAULT 'XOF' CHECK (currency = 'XOF'),
  processor_fee_xof BIGINT NOT NULL DEFAULT 0 CHECK (processor_fee_xof >= 0),
  provider_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS sp_payment_transactions_enrollment_idx
  ON sp_payment_transactions(enrollment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS sp_payment_transactions_status_idx
  ON sp_payment_transactions(status, created_at DESC);

CREATE TABLE IF NOT EXISTS sp_payment_events (
  id BIGSERIAL PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('flutterwave')),
  provider_event_id TEXT NOT NULL UNIQUE,
  tx_ref TEXT,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sp_payment_events_tx_ref_idx
  ON sp_payment_events(tx_ref, received_at DESC);
