BEGIN;

-- 删除原来的全局域名唯一约束。
ALTER TABLE companies
    DROP CONSTRAINT companies_domain_key;

-- 每个账户内，域名保持唯一。
ALTER TABLE companies
    ADD CONSTRAINT companies_user_domain_key
    UNIQUE (user_id, domain);

COMMIT;