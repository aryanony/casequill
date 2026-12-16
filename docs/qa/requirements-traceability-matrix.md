# Requirements Traceability Matrix (`docs/qa/requirements-traceability-matrix.md`)

| Req ID | PRD Requirement | Implementation Artifact | Verification Test IDs | Status |
|---|---|---|---|---|
| `REQ-01` | 9 explicit clinical fact states; blank never normal/negative | `packages/schemas`, `packages/domain`, `packages/composer`, `FactStateSelector.tsx` | `CS-001`, `CS-005`, `composer.test.ts` | `PASS` |
| `REQ-02` | General Medicine Long, Short & 90-Second Quick Note draft templates | `packages/templates/src/medicine/*.json` | `CS-002`, `INT-001`, `INT-002`, Playwright E2E | `PASS` |
| `REQ-03` | Synthetic sample cases (`CQ-SYN1-M`, `CQ-SYN2-S`) clearly badged & immutable | `synthetic-cases.json`, `TodayView.tsx`, `CaptureSectionView.tsx` | `CS-002`, `INT-001`, Screenshot 1–2 | `PASS` |
| `REQ-04` | Exact PRD save-state labels (never ambiguous `"Saved"`) | `packages/domain/src/factStates.ts`, `SaveStateIndicator.tsx` | `domain.test.ts`, Playwright E2E | `PASS` |
| `REQ-05` | Deterministic Case Sheet, source-only ISBAR (empty A/R stay `Not entered`), Viva Cue Card | `packages/composer/src/index.ts`, `CaseSheetView`, `IsbarView`, `PresentationView` | `CS-004`, `composer.test.ts` | `PASS` |
| `REQ-06` | De-identification reminder + pattern scan warning without silent mutation | `packages/domain/src/deidentification.ts`, `DeIdConfirmModal.tsx` | `CS-007`, Playwright `Escape`/focus test | `PASS` |
| `REQ-07` | Full local case lifecycle (create, edit, duplicate, archive, restore, delete, Quick→Long) | `apps/app/src/lib/dexie-db.ts`, `CasesListView.tsx` | `INT-002`, `INT-003`, Playwright E2E | `PASS` |
| `REQ-08` | Offline-first IndexedDB persistence + Dexie v1→v2 upgrade + conflict copy preservation | `apps/app/src/lib/dexie-db.ts`, `public/sw.js` | `INT-003`, `INT-006`, `INT-007`, Playwright offline reload | `PASS` |
| `REQ-09` | Granular unbundled revocable consent + section-level template feedback | `AccountPrivacyView.tsx`, `CaptureSectionView.tsx`, `dexie-db.ts` | `INT-004`, `INT-005`, Playwright E2E | `PASS` |
| `REQ-10` | Versioned `/api/v1` contract (auth, ownership/IDOR, strict Zod, conflict copy, idempotency, rate limit, zero-payload logging) | `apps/api/src/router.ts` | `SEC-001`–`SEC-006` | `PASS` (local contract) |
| `REQ-11` | Strictly 10 core Postgres tables with `FORCE ROW LEVEL SECURITY` + append-only triggers | `supabase/migrations/0001_initial_core_schema.sql` | `ARC-001` (static) | `PASS` (static) / `BLOCKED` (live Postgres `pgTAP`) |
| `REQ-12` | Live Supabase Auth & real multi-device cloud sync | Pending staging environment | — | `BLOCKED` |
| `REQ-13` | AI completely disabled (Gate 0) | `packages/config`, zero `@google/genai` imports | `ARC-004`, `dist/` grep scan | `PASS` |
| `REQ-14` | Public marketing site isolation (`apps/site`) + SEO (`robots.txt`, `sitemap.xml`) | `apps/site/app/routes.ts`, `apps/site/public/*` | `ARC-003` | `PASS` |
| `REQ-15` | WCAG 2.2 AA accessibility + 360px–1440px responsive + A4 print layout | `apps/app`, `packages/ui`, `src/index.css` | Playwright `axe-core`, 6-viewport check, A4 print screenshot | `PASS` |
| `REQ-16` | Clinician template approval (`D-03`) & Indian legal/DPDP review (`D-02`, `D-06`) | Human governance gates | — | `BLOCKED` (pending human sign-off) |
