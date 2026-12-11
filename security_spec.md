# OutLawZ Automation — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin RBAC**: Only verified Google users whose email matches `net2outlawzz@gmail.com` or whose `uid` exists in `/admins/{uid}` with `email_verified == true` may perform CMS writes, media uploads, project updates, integration management, or read/manage client inquiries.
2. **Draft & Private Content Isolation**: Unpublished CMS pages (`status != 'published'`), disabled page blocks (`enabled != true`), unpublished portfolio projects (`published != true`), `projectIntegrations`, `githubSyncLogs`, `inquiries`, `inquiries/*/notes`, `inquiries/*/followups`, and `activityLogs` must NEVER be readable by unauthenticated or non-admin clients.
3. **PII Isolation on Inquiries**: Unauthenticated users may `create` an inquiry ONLY with `status == 'New'`, empty admin-only fields (`assignedTo == ''`, `quotationAmount == ''`), server timestamp validation (`request.time`), and strict string bounds. Only admins may `get`, `list`, `update`, or `delete` inquiries.
4. **No Secret Storage in Firestore**: GitHub tokens, webhook secrets, and SMTP passwords live exclusively in server-side `process.env` or server memory—never in Firestore documents or frontend code.
5. **Immutable Audit Logs**: `activityLogs` records require `actorUid == request.auth.uid`, `createdAt == request.time`, and disallow `update` or `delete`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Shadow Admin Self-Promotion**: Unverified or non-admin user writes `/admins/{uid}` with `role: 'admin'` -> `PERMISSION_DENIED`.
2. **Email Spoofing (`email_verified: false`)**: User token claims `email: 'net2outlawzz@gmail.com'` with `email_verified: false` attempts CMS update -> `PERMISSION_DENIED`.
3. **Draft Page Leak**: Unauthenticated client runs `getDoc` or `getDocs` on `/pages` where `status == 'draft'` -> `PERMISSION_DENIED`.
4. **Disabled Block Read**: Unauthenticated client reads `/pages/{publishedId}/blocks/{disabledBlockId}` -> `PERMISSION_DENIED`.
5. **PII Inquiry Scrape**: Unauthenticated or non-admin user attempts `getDocs(collection(db, 'inquiries'))` -> `PERMISSION_DENIED`.
6. **Inquiry Status Tampering on Submit**: Public user creates inquiry with `status: 'Quoted'` or `assignedTo: 'hacker'` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection on Inquiry**: Public user creates inquiry with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Client attempts to create `/inquiries/<1500-char-id>` or `/pages/bad$id` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: Public user submits inquiry with 10,000-char `description` (> 4000 limit) -> `PERMISSION_DENIED`.
10. **Timestamp Spoofing**: Client creates inquiry or activity log with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
11. **Audit Log Tampering**: Admin attempts to `update` or `delete` an existing `/activityLogs/{logId}` -> `PERMISSION_DENIED`.
12. **Integration Credential Leak**: Non-admin attempts to read `/projectIntegrations/{id}` or `/githubSyncLogs/{id}` -> `PERMISSION_DENIED`.
