# CaseQuill — Product & Codebase Audit

**Audit Date:** 2026-12-26  
**Scope:** Full monorepo audit (`apps/site`, `apps/app`, `apps/admin`, `apps/api`, `packages/*`, `supabase/migrations/*`, `tests/*`, `server.ts`).

## What Already Worked
- Monorepo architecture across `site`, `app`, `admin`, `api`, and 6 shared packages (`config`, `schemas`, `domain`, `templates`, `composer`, `ui`).
- 9-state clinical fact model (blank NEVER silently converts to normal) + De-ID heuristic scanner + 6 PRD save states.
- 9 published department history templates + 20-department roadmap metadata + immutable synthetic fixtures.
- Fail-closed Express `/api/v1` router with 6-role Admin RBAC, MFA enforcement on mutations, and `0001`–`0005` forward-only Supabase migrations (`0006` marked proposed only).
- Offline-first Dexie v2 client storage and static-only Service Worker.

## Defects Found & Repaired
1. **`server.ts` API parity gap:** Local Node server mounted only `/api/clinical/*`, not `/api/v1/*`. **Fixed** by mounting `createCaseQuillApiApp` at `/api/v1`, restoring `/api/v1` prefix on `req.url` so sub-routing matches `api/_vercel-entry.ts`.
2. **Stale Stage 20 integration test:** `tests/integration/stage20-growth-lifecycle.test.ts` referenced the removed `pro` plan tier. **Fixed** by switching to two active `plus` yearly checkouts with registered buyer tokens (`tok-coupon-buyer-2`, `tok-coupon-buyer-3`).
3. **Missing Medical Library / OCR / RAG subsystem:** Confirmed 0 existing files across repo. Built cleanly in `packages/domain/src/libraryRag.ts`, `supabase/migrations/0007_medical_library_ocr_rag_governance.sql`, `apps/api/src/library-router.ts`, `apps/app/src/lib/library-store.ts`, `apps/app/src/features/Library/MedicalLibraryView.tsx`, and `apps/admin/src/AdminLibraryView.tsx`.
4. **Stale status docs:** `IMPLEMENTATION_STATUS.md` still reflected Stage 10 (77 tests). **Updated** to current verified state (228/228 tests passing across 37 files).

## Still Blocked Externally
- Live Supabase remote migration deployment (`0001`–`0007`) and pgTAP RLS checks.
- Live Vercel staging deployment and secret injection.
- Physical iPhone/Android hardware testing, clinical faculty template/book sign-off, and DPDP legal review.
