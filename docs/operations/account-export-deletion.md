# Account Export & Deletion Operations Policy

## 1. Local Device Export & Shared-Device Wipe (Implemented & Verified)
- **Export:** Account -> **Export local data (JSON)** generates a portable JSON snapshot (`casequill.local_export.v2`) containing all local cases, granular consent records, section feedback notes, and queued sync op count.
- **Shared-Device Wipe:** Account -> **Clear local browser data** requires explicit two-step confirmation and clears `cases`, `localRevisions`, `syncOperations`, `consentRecords`, and `sectionFeedback` from IndexedDB.

## 2. Authenticated Cloud Export & Account Deletion Contract (`/api/v1`)
- `POST /api/v1/account/export` returns only records owned by the authenticated principal and records an append-only audit event (`account.export_requested`).
- `POST /api/v1/account/delete-request` requires the exact confirmation phrase `"DELETE MY ACCOUNT"` (rejecting missing or mismatched input with `400`), records a deletion schedule + audit event (`account.delete_requested`), and awaits background hard-purge worker execution once live Supabase Auth + Postgres are provisioned (`BLOCKED` in local container).
- **Legal Retention Review (`D-02`, `D-06`):** Exact deletion SLA window and audit-log anonymization rules must be signed off by Indian legal counsel before public launch.
