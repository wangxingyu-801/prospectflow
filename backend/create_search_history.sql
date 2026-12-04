BEGIN;

CREATE TABLE search_history (
    id UUID PRIMARY KEY,
    keyword TEXT NOT NULL DEFAULT '',
    market TEXT,
    source TEXT NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN ('queued', 'running', 'succeeded', 'failed')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ
);

CREATE INDEX search_history_created_at_idx
    ON search_history (created_at DESC);

COMMIT;