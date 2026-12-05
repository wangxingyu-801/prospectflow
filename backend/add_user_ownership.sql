BEGIN;

-- 登录会话。只保存令牌的哈希值，不保存原始令牌。
CREATE TABLE IF NOT EXISTS user_sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS user_sessions_user_id_idx
    ON user_sessions (user_id);

-- 为公司和搜索历史预留所属用户字段。
-- 旧记录暂时保留为空，后续再归属到你的账户。
ALTER TABLE companies
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id);

ALTER TABLE search_history
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id);

CREATE INDEX IF NOT EXISTS companies_user_id_idx
    ON companies (user_id);

CREATE INDEX IF NOT EXISTS search_history_user_id_idx
    ON search_history (user_id);

COMMIT;