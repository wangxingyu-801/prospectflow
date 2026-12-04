BEGIN;

ALTER TABLE companies
    ADD COLUMN industry TEXT,
    ADD COLUMN stage TEXT,
    ADD COLUMN score INTEGER CHECK (score BETWEEN 0 AND 100),
    ADD COLUMN follow_up BOOLEAN,
    ADD COLUMN description TEXT,
    ADD COLUMN fit_reason TEXT;

COMMIT;