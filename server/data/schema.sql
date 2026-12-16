CREATE TABLE IF NOT EXISTS sp_users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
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
