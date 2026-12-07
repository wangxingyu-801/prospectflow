-- Apply before enabling email verification or password reset.
-- Store only hashes of one-time tokens, never the links sent to users.
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS auth_email_tokens (
    token_hash CHAR(64) PRIMARY KEY,
    purpose TEXT NOT NULL CHECK (purpose IN ('register', 'verify', 'reset')),
    email TEXT NOT NULL,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ((purpose = 'register' AND user_id IS NULL)
        OR (purpose IN ('verify', 'reset') AND user_id IS NOT NULL))
);

ALTER TABLE auth_email_tokens ADD COLUMN IF NOT EXISTS pending_password_hash TEXT;

CREATE INDEX IF NOT EXISTS auth_email_tokens_expiry_idx
    ON auth_email_tokens (expires_at);

CREATE INDEX IF NOT EXISTS auth_email_tokens_email_purpose_idx
    ON auth_email_tokens (email, purpose, created_at);

-- Kept separately from tokens, so unsuccessful deliveries still count towards limits.
CREATE TABLE IF NOT EXISTS auth_email_requests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email_hash CHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS auth_email_requests_created_idx ON auth_email_requests (created_at);
CREATE INDEX IF NOT EXISTS auth_email_requests_email_idx ON auth_email_requests (email_hash, created_at);
