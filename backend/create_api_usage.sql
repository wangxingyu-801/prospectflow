CREATE TABLE IF NOT EXISTS api_usage (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    category TEXT NOT NULL CHECK (category IN ('search', 'gemini')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS api_usage_category_created_idx
    ON api_usage (category, created_at);

CREATE INDEX IF NOT EXISTS api_usage_user_category_created_idx
    ON api_usage (user_id, category, created_at);
