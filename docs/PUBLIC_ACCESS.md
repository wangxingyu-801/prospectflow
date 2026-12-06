# Public access and usage limits

Registration remains disabled in production unless `PUBLIC_REGISTRATION_ENABLED=1`
is explicitly set. Before enabling it, install `backend/create_api_usage.sql`,
verify quotas using an isolated test database, and review hosting, API billing,
and the registration protections. Email ownership verification and password
reset are not implemented.

Paid-provider attempts are reserved transactionally in PostgreSQL before a call
is started. For each UTC day, each account can reserve up to 3 search operations
and 3 Gemini operations; all accounts together can reserve up to 10 of each.
Gemini extraction and email generation share the Gemini category. Demo searches
do not use these quotas. Reservations are not refunded on failure. Automatic
provider retries can make more than one provider request per reserved operation,
and platform/account usage outside this app is not counted. These limits are
not a provider billing cap.

The production Nginx registration and login limits use the immediate client IP.
When deployed behind Render's proxy this may be a shared proxy IP, so multiple
visitors can share a bucket. Do not trust arbitrary forwarded IP headers without
first configuring a verified trusted proxy boundary.
