CREATE TABLE IF NOT EXISTS data_connections (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, provider)
);
ALTER TABLE data_connections DROP CONSTRAINT IF EXISTS data_connections_provider_check;
ALTER TABLE data_connections ADD CONSTRAINT data_connections_provider_check CHECK (provider IN ('google_sheets', 'power_bi', 'excel'));
