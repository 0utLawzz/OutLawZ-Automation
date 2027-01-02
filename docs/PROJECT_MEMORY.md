# Project memory
- Source of truth: 0utLawzz/OutLawZ-Automation; base main d8a60b6 (11 Dec 2026).
- Existing Vercel project portfolio, production homepage https://portfolio-sigma-five-cb8xpji5qg.vercel.app returned HTTP 200 on 1 Jan 2027; admin/API returned 404. Existing Codex-hosted Work, Rewired is a separate design reference; untouched.
- Preserve existing Firebase project and named Firestore database. Google provider, authorized domains, existing rule state, storage credentials, and SMTP delivery require verification by the project owner. Never initialize against live data without approval.
- The Vite SPA must provide deep-link rewrites and use the shared Express API through the serverless adapter. Serverless cannot rely on persistent local disk or runtime token mutations. Local data stays outside public/.
- Tests use only mock data, no external email or live writes. Confirm actual Vercel preview and administrator login before declaring production operational.
