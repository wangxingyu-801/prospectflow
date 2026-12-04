BEGIN;

ALTER TABLE search_history
    ADD COLUMN results_json JSONB,
    ADD COLUMN error_message TEXT;

COMMIT;