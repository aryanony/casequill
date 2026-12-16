# CaseQuill Production Release Checklist

Every item below must be `PASS` (with human sign-off where noted) before transitioning from local prototype to public launch:

## Engineering & Clinical Safety Gates
- [x] `npm run typecheck` passes with 0 errors.
- [x] `npm run test` (unit + integration + security suites) passes 100% on synthetic fixtures.
- [x] `npm run build` succeeds with code-split vendor chunks and zero secret or AI SDK leakage in `dist/`.
- [x] Live Chromium E2E, WCAG 2.2 AA (`axe-core`), 360px–1440px responsive overflow, keyboard modal escape/focus restoration, offline persistence, and A4 `@media print` checks pass.
- [x] AI remains Gate 0 disabled (`ARC-004`).
- [ ] **BLOCKED (Infrastructure):** Live Supabase Auth, live Postgres migration execution (`0001_initial_core_schema.sql`), live `pgTAP` RLS cross-user isolation tests, and cloud sync conflict tests run in staging (`ap-south-1`).
- [ ] **BLOCKED (Cross-Browser/Device):** Real Safari iOS, Chrome Android, and Firefox manual verification.
- [ ] **BLOCKED (Scale):** 50-user remote concurrency and rate-limit load test against staging API.

## Human Governance Gates (Mandatory Before Launch)
- [ ] `D-01` Brand, trademark & domain clearance (CaseQuill vs VivaTrellis).
- [ ] `D-02` Age eligibility model (17-year-old 1st-year MBBS) & applicable legal approval (keeps personalised registration gated until approved).
- [ ] `D-03` Qualified General Medicine clinician review & independent sign-off of `medicine.long_case`, `medicine.short_case`, and `medicine.quick_note` templates (removing `Draft template — clinical review pending` only after formal approval).
- [ ] `D-04` Commercial AI provider & zero-retention contract — **deferred**; AI remains permanently disabled under Gate 0 for MVP.
- [ ] `D-05` Supabase region (`ap-south-1` Mumbai), hosting plan & infrastructure suitability sign-off.
- [ ] `D-06` Indian legal & regulatory review (DPDP Act, Terms, Privacy, MDS classification, CERT-In).
- [ ] `D-07` De-identification enforcement policy decision (hard block vs explicit second-step confirmation).
- [ ] `D-11` Supabase Auth staging/production OAuth & magic-link provider configuration.
