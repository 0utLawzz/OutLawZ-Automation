# OutLawZ Automation — Website, CMS, GitHub Integration & Client CRM

**Brand Tagline:** INNOVATE. AUTOMATE. GROW.
**Brand Motto:** BE THE NAME.
**Primary Contact:** `net2outlawzz@gmail.com` · WhatsApp `+92 332 5195959` · GitHub `@0utLawzz`

---

## 1. Architecture Overview

This platform pairs a mobile-first public agency website with a Firebase-backed CMS, an Express API server (`server.ts`), a server-side GitHub REST API integration, and a Client Inquiry CRM.

### Directory Structure

```text
├── server.ts                          # Express server (port 3000) + Vite middleware + SEO routes
├── firestore.rules                    # Hardened Firestore security rules (schema + admin RBAC)
├── firebase-blueprint.json            # Firestore data model blueprint
├── firebase-applet-config.json        # Firebase project configuration
├── eslint.config.js                   # Security rules ESLint validator config
├── public/
│   ├── assets/aistudio/               # Original OutLawZ brand logo and corporate banners
│   └── uploads/                       # Server-stored uploaded media & inquiry attachments
└── src/
    ├── server/
    │   ├── auth.ts                    # Firebase ID token verification & admin authorization
    │   ├── github.ts                  # GitHub REST API integration, token masking & webhook HMAC
    │   ├── integrations.ts            # SSRF-safe external REST endpoint test runner
    │   ├── notifications.ts           # Spam-checked inquiry validator & optional SMTP dispatcher
    │   └── uploads.ts                 # Multer MIME-filtered uploads & path-safe file deletion
    ├── lib/
    │   ├── firebase.ts                # Firebase App, Auth, Firestore initialization & authFetch
    │   └── sound.ts                   # Optional Web Audio UI feedback (off by default)
    ├── services/
    │   └── cmsService.ts              # Typed Firestore CRUD for CMS, GitHub projects, Media & CRM
    ├── data/
    │   └── cmsDefaults.ts             # Initial OutLawZ pages, blocks, services, nav & starter builds
    ├── types/
    │   └── cms.ts                     # Shared TypeScript interfaces and CRM constants
    └── components/
        ├── public/                    # CMS-rendered public pages, blocks, portfolio & contact form
        └── admin/                     # /admin console (Dashboard, Pages, Media, GitHub, CRM, Settings)
```

---

## 2. Environment Variables & Secrets

Configure these in AI Studio Secrets or a local `.env` file (never commit secrets):

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | Recommended | GitHub Personal Access Token (`public_repo` / `read:user` read-only) for higher API limits (`5,000 req/hr`) and repository syncing for `0utLawzz`. |
| `GITHUB_WEBHOOK_SECRET` | Optional | Enables HMAC-SHA256 verification on `POST /api/github/webhook`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | Enables automatic transactional email notifications when clients submit inquiries. |
| `ADMIN_ALERT_EMAIL` | Optional | Recipient email for inquiry alerts (defaults to `net2outlawzz@gmail.com`). |
| `ADMIN_EMAILS` | Optional | Comma-separated extra authorized Google admin emails alongside `net2outlawzz@gmail.com`. |
| `APP_URL` | Auto-set | Base public URL used by `/robots.txt` and `/sitemap.xml`. |

---

## 3. Initial Admin Setup & CMS Initialization

1. Open `/admin` in the browser.
2. Sign in with Google using the authorized primary administrator email (`net2outlawzz@gmail.com` or an address configured in `ADMIN_EMAILS`).
   - Note: Both Express (`/api/admin/*`) and Firestore (`firestore.rules`) require a verified email (`email_verified === true`).
3. On the **Dashboard** tab, click **Initialize CMS Data** once to write the default 6 pages (`home`, `about`, `services`, `portfolio`, `process`, `contact`), blocks, navigation links, media library entries, and starter portfolio projects to Firestore.
   - Before initialization, the public website gracefully renders the built-in default OutLawZ content so visitors never see a blank page.

---

## 4. GitHub Integration & Webhooks

- All GitHub REST API requests run strictly on the server (`/src/server/github.ts`). Tokens are never sent to browser JavaScript.
- In `/admin` → **GitHub & Projects**, you can:
  - Fetch public repositories for `0utLawzz` (or another GitHub username) including stars, forks, language, and latest commit message/SHA.
  - Import or refresh repositories into Firestore `projects`, override descriptions, assign custom display images, toggle `Featured` / `Published`, or add non-GitHub custom projects.
  - Replace or revoke the runtime token in memory, or restore `process.env.GITHUB_TOKEN`.
  - Inspect API rate-limit quota, sync history, and error logs.
  - Configure optional GitHub repository webhooks pointing to `POST https://<your-domain>/api/github/webhook` with `GITHUB_WEBHOOK_SECRET` for `X-Hub-Signature-256` verification.

---

## 5. Server API Reference

### Public Endpoints
- `GET /api/health` — Service health check.
- `GET /robots.txt` — Crawler policy disallowing `/admin` and `/api/`.
- `GET /sitemap.xml` — Dynamic XML sitemap for core public routes.
- `POST /api/uploads/inquiry` — Multipart attachment upload (`PDF`, `PNG`, `JPG`, `WEBP`, `GIF`, `TXT`, max 5 MB).
- `POST /api/inquiries/notify` — Honeypot + input validation + optional SMTP alert.
- `POST /api/github/webhook` — GitHub webhook receiver (HMAC-SHA256 verified requires `GITHUB_WEBHOOK_SECRET`).

### Protected Admin Endpoints (`Authorization: Bearer <Firebase ID Token>`)
- `GET /api/admin/me` — Validates admin session.
- `GET /api/admin/github/status` — Returns masked token status, rate limits, webhook state, and recent error logs.
- `GET /api/admin/github/repos?username=0utLawzz` — Fetches public repositories + latest commit metadata.
- `POST /api/admin/github/token` — Verifies and activates a local-only runtime GitHub token.
- `DELETE /api/admin/github/token` — Revokes the active runtime token.
- `POST /api/admin/github/token/restore` — Restores `process.env.GITHUB_TOKEN`.
- `POST /api/admin/integrations/test` — SSRF-safe server-side REST endpoint test runner.
- `GET /api/admin/notifications/status` — Reports whether SMTP env vars are configured.
- `POST /api/admin/media/upload` — Uploads image assets (`PNG`, `JPG`, `WEBP`, `GIF`, max 8 MB) to `/public/uploads/`.
- `DELETE /api/admin/media/file/:filename` — Deletes an uploaded file safely inside `/public/uploads/`.

---

## 6. Local Build, Verification & Backup

```bash
# Type check
npm run lint

# Security rules validation
npx eslint firestore.rules

# Production build & server start
npm run build
npm run start
```

### Backup & Recovery
- **Database:** Enable automated daily Firestore backups in the Firebase / Google Cloud Console for database `ai-studio-outlawzautomatio-32f62b33-5393-45ac-a011-46f0302fce2a`.
- **CRM Export:** Administrators can export filtered inquiries anytime via **Client CRM → Export CSV**.
- **Media:** Back up local `data/uploads/` or the hosted private Firebase Storage bucket alongside Firestore exports before migrating servers.

## Deployment repair (January 2027)

See [INSTALL.md](INSTALL.md) and [project memory](docs/PROJECT_MEMORY.md). The Vercel deployment uses Vite plus a shared Express serverless adapter. The previous homepage-only deployment returned 404 on /admin and /api/health. Hosted uploads require persistent Firebase Storage credentials; public visitors cannot retrieve private inquiry attachments. Hosted GitHub token management uses encrypted project environment settings. Run npm ci, npm run lint, npm test and npm run build.
