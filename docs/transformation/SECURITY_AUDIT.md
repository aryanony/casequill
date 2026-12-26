# CaseQuill — Security & Access Control Audit

## Implemented Controls
1. **Authentication & Ownership:** Bookmarks, reading progress, and private annotations require a verified Bearer token on `/api/v1/library/*` and derive `ownerId` strictly from the verified principal (never client payloads). Cross-user read isolation verified by tests.
2. **Admin RBAC & MFA:** All `/api/v1/admin/library/*` routes enforce role allowlists across the 6 admin roles and require verified MFA on every mutation.
3. **Separation of Duties:** Book uploaders cannot approve or publish their own uploaded books (`403 SEPARATION_OF_DUTIES` enforced on both API and Admin UI).
4. **Upload Hardening:** PDF magic-header validation, 25 MB size limit, rejection of active `/JavaScript`, `/JS`, and `/Launch` actions, and SHA-256 duplicate prevention.
5. **Untrusted Content Defense:** Prompt-injection neutralization runs during ingestion before chunks enter the retrieval index.
6. **Zero Secret Exposure:** Server-side environment secrets never appear in frontend bundles or API responses. Admin credential panel remains metadata-only.
7. **Database Isolation:** Migration `0007` enables and forces Row Level Security (`ENABLE + FORCE ROW LEVEL SECURITY`) on every new table (remote `pgTAP` verification pending credentials).
