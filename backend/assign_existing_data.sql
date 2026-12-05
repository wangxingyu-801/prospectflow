\prompt '请输入刚才正确注册的邮箱: ' account_email

BEGIN;

-- 将输入的邮箱保存在本次数据库连接中。
SELECT set_config(
    'nordic.account_email',
    lower(trim(:'account_email')),
    false
);

-- 找不到账户时停止，避免误操作。
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE email = current_setting('nordic.account_email')
    ) THEN
        RAISE EXCEPTION '没有找到这个邮箱对应的账户，请检查邮箱。';
    END IF;
END
$$;

-- 把尚未归属的公司分配给该账户。
UPDATE companies
SET user_id = (
    SELECT id
    FROM users
    WHERE email = current_setting('nordic.account_email')
)
WHERE user_id IS NULL;

-- 把尚未归属的搜索历史分配给该账户。
UPDATE search_history
SET user_id = (
    SELECT id
    FROM users
    WHERE email = current_setting('nordic.account_email')
)
WHERE user_id IS NULL;

-- 邮件草稿跟随所属公司。
UPDATE email_drafts AS draft
SET user_id = company.user_id
FROM companies AS company
WHERE draft.company_id = company.id
  AND draft.user_id IS NULL
  AND company.user_id = (
      SELECT id
      FROM users
      WHERE email = current_setting('nordic.account_email')
  );

-- 销售阶段记录跟随所属公司。
UPDATE sales_pipeline_events AS event
SET user_id = company.user_id
FROM companies AS company
WHERE event.company_id = company.id
  AND event.user_id IS NULL
  AND company.user_id = (
      SELECT id
      FROM users
      WHERE email = current_setting('nordic.account_email')
  );

COMMIT;