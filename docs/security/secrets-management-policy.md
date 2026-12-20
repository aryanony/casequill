# CaseQuill Secrets Management Policy

## 1. Non-Negotiable Rules
1. **No Raw Secrets in Admin UI or Application Database**: Secret values (`SUPABASE_SERVICE_ROLE_KEY`, OAuth client secrets, VAPID private keys, database passwords, webhook signing keys) must **never** be pasted into the Admin Control Centre, returned by `/api/v1/admin/*`, or stored in PostgreSQL tables.
2. **Metadata-Only Credential Registry**: The Admin Control Centre displays only non-secret operational metadata: environment variable name, configuration presence (`configured` / `missing` / `unknown`), owning team, rotation interval, last non-secret verification timestamp, and deep link to the authoritative provider console.
3. **API Boundary Secret Rejection**: `PATCH /api/v1/admin/environments/:env/config` rejects any payload key matching secret patterns (`secret`, `api_key`, `service_role`, `password`, `private_key`, `token`, `dsn`, `jwt`, `credential`) with `400 SECRET_STORAGE_FORBIDDEN`.
4. **Client Bundle Isolation**: Only strictly public, RLS-constrained variables (`VITE_*`) may enter frontend bundles. Production builds are scanned to guarantee zero service-role keys, zero private tokens, and zero AI SDKs (`@google/genai`) appear in `dist/assets/`.
5. **Rotation & Least Exposure**:
   - `SUPABASE_SERVICE_ROLE_KEY`: Rotate every 90 days in Supabase Dashboard & Vercel/API host secret store.
   - OAuth & Monitoring credentials: Rotate every 180 days.
   - Never log Authorization headers, cookies, or request bodies in structured API logs or error monitoring.
