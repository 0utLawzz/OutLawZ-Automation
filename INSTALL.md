# Install OutLawZ Automation

## Local
1. Install Node 24 LTS and Git.
2. Clone this repository, run `npm ci`.
3. Copy `.env.example` to `.env` and fill only the optional services you use.
4. Run `npm run dev`, then open http://localhost:3000.
5. `npm run lint && npm test && npm run build`; `npm start` serves the production build.

The original Bun lock is archived under docs; package-lock.json is the supported lockfile.

## Existing Vercel project (portfolio)
Use the existing GitHub-linked Vercel project, not a duplicate deployment. Preset Vite, Node 24, build npm run build, output dist, install npm ci. The repository's vercel.json connects frontend deep links and Express API. Confirm preview before production. Set APP_URL to the production URL.
* **Firebase Auth:** enable Google provider; add the exact preview and production hostnames under authorized domains. Verify the administrator Google email (net2outlawzz@gmail.com). Existing Firestore configuration remains in place. Deploy/verify the intended named database's rules only after reviewing them. Do not initialize or overwrite existing CMS content by default.
* **GitHub:** optional GITHUB_TOKEN (fine-grained read-only); optionally GITHUB_WEBHOOK_SECRET. The hosted app uses encrypted Vercel environment variables; local runtime overrides only work locally.
* **Persistent attachments/media:** on Vercel, configure FIREBASE_SERVICE_ACCOUNT_JSON as an encrypted server-only secret for the existing Firebase Storage bucket, scoped to needed object access. This enables private client attachments and media; absent credentials, uploads explicitly return 503. No external upload is accepted until persistence is configured. The platform body limit makes hosted files max 4MB. For local use, files live in data/uploads; migrate any older public/uploads files there with backups before building.
* **Email:** optional SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, ADMIN_ALERT_EMAIL. Without these CRM can still save inquiries, but email alerts are not sent.
* **Custom integration runner:** disabled by default. Add only explicitly trusted HTTPS hostnames to INTEGRATION_TEST_HOSTS. Credential names must start INTEGRATION_TEST_SECRET_ and be explicitly mapped by hostname in INTEGRATION_TEST_CREDENTIALS. No redirects are followed.

Smoke check: /, /admin, /about respond with SPA HTML; /api/health JSON 200; unauthenticated /api/admin/me JSON 401; unknown /api paths 404. Sign in and confirm authorized admin reads, a deliberately approved test inquiry, and private attachment download. Do not perform a public test on the live site without authorization.
