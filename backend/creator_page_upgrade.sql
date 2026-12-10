-- Run once against the existing SKYNZ PostgreSQL database before starting the upgraded backend.
-- Additive migration: preserves existing creator pages.
ALTER TABLE pages ADD COLUMN IF NOT EXISTS second_embed_url VARCHAR(500) DEFAULT '';
ALTER TABLE pages ADD COLUMN IF NOT EXISTS social_links JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE pages ADD COLUMN IF NOT EXISTS theme VARCHAR(20) NOT NULL DEFAULT 'emerald';

ALTER TABLE pages ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE creators ALTER COLUMN password DROP NOT NULL;
ALTER TABLE creators ADD COLUMN IF NOT EXISTS adult_verified BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS email_sign_in_codes (
  email_digest TEXT PRIMARY KEY,
  code_digest TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

ALTER TABLE pages ADD COLUMN IF NOT EXISTS use_custom_layout BOOLEAN NOT NULL DEFAULT FALSE;
