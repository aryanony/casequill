# CaseQuill Threat Model (Phase 1 Baseline)

## Assets Protected
- User-authored clinical learning notes and structured facts (treated as sensitive even when direct patient identifiers are prohibited).
- User authentication sessions and consent records (Phase 2+).
- Integrity of published clinical template versions.

## Key Threats & Mitigations
| Threat | Boundary | Mitigation | Status |
| :--- | :--- | :--- | :--- |
| Accidental entry of patient PII/PHI | Client Capture & Copy | No patient identity schema fields; random `case_ref`; persistent warning; local regex pattern scanner + mandatory De-ID modal before copy; no photo/audio uploads. | Implemented in Phase 1 prototype |
| Blank clinical fields interpreted as normal/negative | Domain & Composer | 9 explicit fact states; `not_entered` rendered explicitly; zero preselected normals. | Implemented & unit-tested |
| Private case data cached in generic Service Worker | Browser PWA | Static-asset-only `sw.js` explicitly skips `/api/*`, auth headers, and non-GET requests; private drafts live only in Dexie/IndexedDB. | Implemented in Phase 1 |
| Cross-user access (IDOR / RLS bypass) | API & PostgreSQL | RLS policies + `FORCE ROW LEVEL SECURITY` on all 10 tables in `0001_initial_core_schema.sql`; owner immutability & role-escalation triggers; `/api/v1` ownership checks (`404`); RLS-preserving Supabase user client (`apps/api/src/supabase-adapter.ts`); 12-assertion `pgTAP` suite (`supabase/tests/0001_rls_security.pgtap.sql`). | Local `/api/v1` IDOR & static SQL tests `PASS`; live staging `pgTAP` `BLOCKED` |
| Shared-device data leakage between students | Browser IndexedDB | Explicit `clearLocalWorkspaceForAccountSwitch` blocks silent overwrite of unsynced drafts and wipes local DB on confirmed switch; sign-out revokes browser session cleanly. | Implemented & tested (`multi-device-sync.test.ts`) |
| Oversized / malformed payload DoS & burst abuse | API Edge | Express 256 KB body limit (`413`), malformed JSON handler (`400`), per-account sliding-window rate limiter (`429`), maintenance-mode mutation lock (`503`). | Implemented & load-tested (`api-concurrency.test.ts`) |
| Leakage of notes to free/training AI | AI Boundary | AI completely disabled (`Gate 0`, `D-04`); zero AI SDK imports or outbound calls; verified via CI/build scan of `dist/assets/*`. | Enforced & verified (`PASS`) |
| Search engine indexing of private workspace | Web Edge | `noindex, nofollow` meta tags + staging Vercel `X-Robots-Tag: noindex, nofollow` across `site`, `app`, `api` staging configs. | Implemented (`PASS`) |
