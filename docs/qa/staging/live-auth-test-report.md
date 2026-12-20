# CaseQuill — Live Authentication Test Report (Stage 8)

**Date:** 2026-12-16  
**Overall Live Auth Verification Status:** `BLOCKED` (external staging Supabase Auth project & Google OAuth credentials not provisioned in this container)  
**Client & Server Auth Integration Code Status:** `PASS`

---

## 1. Implemented Authentication Architecture

- **Browser Client (`apps/app/src/lib/supabase-client.ts`):**
  - Uses `@supabase/supabase-js` with PKCE (`flowType: 'pkce'`, `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`).
  - Reads **only** browser-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
  - Enforces the `D-02` gate: blocks personalised account sign-in/creation unless `VITE_PERSONALIZED_AUTH_ENABLED === "true"`, while keeping synthetic sample practice available without login.
  - Supports Google OAuth (`signInWithGoogleOAuth`), Email Magic Link (`signInWithEmailMagicLink`), masked email display (`maskEmailForDisplay`), and session sign-out (`signOutAndRevokeSession`).
- **API Verification (`apps/api/src/supabase-adapter.ts` & `apps/api/src/router.ts`):**
  - `createSupabaseTokenVerifier` validates every incoming `Authorization: Bearer <token>` against `supabase.auth.getUser(token)` (fail-closed on network/auth failure).
  - `createSupabaseUserClient` binds downstream queries to the caller's own Bearer JWT so PostgreSQL RLS is always enforced.
  - `apps/api/src/server.ts` refuses to start if `SUPABASE_URL` or `SUPABASE_ANON_KEY` are missing.

---

## 2. Test Matrix

| Test Case | Scope | Status | Evidence / Blocker |
| --- | --- | --- | --- |
| Missing Bearer token rejected (`401 AUTH_REQUIRED`) | Local `/api/v1` contract | `PASS` | `tests/security/api-v1-and-boundaries.test.ts` (`SEC-001`) |
| Invalid/forged Bearer token rejected (`401 AUTH_INVALID`) | Local `/api/v1` contract | `PASS` | `tests/security/api-v1-and-boundaries.test.ts` (`SEC-001`) |
| Expired/invalid token during sync never marks `Synced` | Local sync engine + `/api/v1` | `PASS` | `tests/integration/multi-device-sync.test.ts` (Scenario C) |
| `D-02` gate & unconfigured staging notice renders cleanly in UI | Real headless Chromium (`playwright-cli`) | `PASS` | Verified `[data-testid=staging-auth-card]` on desktop + mobile with 0 console errors & 0 `axe-core` violations |
| Shared-device account switch prevents silent loss of unsynced drafts | Local Dexie + sync guard | `PASS` | `tests/integration/multi-device-sync.test.ts` (Scenario D) |
| Live Google OAuth sign-in callback against staging Supabase | Live Staging Supabase | `BLOCKED` | Requires staging Supabase project + Google OAuth staging client ID/secret (`D-11`) |
| Live Email Magic Link delivery & PKCE session redemption | Live Staging Supabase | `BLOCKED` | Requires staging Supabase SMTP / Auth configuration |
| Live JWT refresh token rotation & post-signout revocation | Live Staging Supabase | `BLOCKED` | Requires live staging Supabase Auth server |
| Live session persistence across reload with real Supabase JWT | Live Staging Supabase | `BLOCKED` | Requires live staging Supabase Auth server |

---

## 3. Unblock Procedure

Once a staging Supabase project and staging OAuth provider are configured (see `supabase-staging-setup.md`), set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`, and `VITE_PERSONALIZED_AUTH_ENABLED="true"` (staging QA only), then execute the four `BLOCKED` live auth checks with two synthetic test accounts (`user-a-synthetic`, `user-b-synthetic`).
