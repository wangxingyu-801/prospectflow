# Email verification and recovery (staged)

The feature is off unless `EMAIL_AUTH_ENABLED=1`. Keep it off until the database migration, provider configuration, integration tests, and delivery tests have all succeeded.

## Setup and safety

1. Apply `backend/create_auth_email_tokens.sql` to the correct database; take a backup first. This migration adds a nullable verification timestamp and token/request tables. It does not mark existing users verified.
2. Configure an approved Brevo transactional sender and API key. Set `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` and the existing HTTPS `PUBLIC_ORIGIN` as secrets/settings on the server. Never commit credentials.
3. Run backend PostgreSQL integration tests, frontend build and browser tests on an isolated test environment. Verify actual delivery with an address you control, including expiry and reuse of links.
4. Before enabling for existing users, tell them that existing unverified accounts must use **Forgot password?** to prove mailbox ownership and set a new password. Existing data remains associated with the same account. Verify that the mailbox is reachable first.
5. Set `EMAIL_AUTH_ENABLED=1` only after the above checks. The old registration endpoint is disabled when the feature is on. Verify a new account and password reset; disable the flag if delivery fails.

The request limit is 3 email requests per address per hour and 50 total over a rolling 24-hour period, including requests for non-existing accounts and delivery failures. These limits are separate from search and AI limits. Brevo can impose additional limits. Email links expire after 30 minutes and are single-use; passwords are chosen after mailbox ownership is established. Resetting a password deletes previous sessions. Provider failures produce the same public response as non-existing addresses; inspect server logs and Brevo delivery logs if email is not received.

This setup does not prove that pre-existing data was originally owned by the current holder of the mailbox. Review any existing unverified accounts before enabling access using password reset.
