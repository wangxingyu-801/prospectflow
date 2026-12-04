BEGIN;

-- 用户基础信息。注册和登录功能在后续阶段实现。
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 联系邮件只保存草稿。
CREATE TABLE email_drafts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id),
    user_id BIGINT REFERENCES users(id),
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX email_drafts_company_id_idx
    ON email_drafts (company_id);

-- 保存销售阶段变化记录。
CREATE TABLE sales_pipeline_events (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id),
    user_id BIGINT REFERENCES users(id),
    stage TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX sales_pipeline_events_company_id_idx
    ON sales_pipeline_events (company_id);

-- 保存一次搜索返回的网页来源。
CREATE TABLE search_sources (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    search_id UUID NOT NULL REFERENCES search_history(id),
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    content TEXT,
    UNIQUE (search_id, url)
);

CREATE INDEX search_sources_search_id_idx
    ON search_sources (search_id);

COMMIT;