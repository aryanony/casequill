# Functional Test Cases Report (`docs/qa/functional-test-cases.md`)

**Execution Environment:** Vitest v5.1.2 (Node v22.24.0 + `fake-indexeddb`) and Headless Chromium via `playwright-cli` against the production Vite build (`vite preview --port 4173`) and live dev preview (`http://localhost:3000`).

| Test ID | Flow / Feature | Execution Method | Result |
|---|---|---|---|
| `FT-001` | Today view renders synthetic Long (`CQ-SYN1-M`) & Short (`CQ-SYN2-S`) samples with `SYNTHETIC — NOT A REAL PATIENT` and `Draft template — clinical review pending` | Playwright (`vite preview`) | `PASS` |
| `FT-002` | Create Medicine Short Case (`CQ-3854-S`), edit title, verify split-view live Case Sheet at 1280px & `Saved on this phone` indicator | Playwright (`vite preview`) | `PASS` |
| `FT-003` | Create Medicine Long Case, click `+ Add chief complaint` (blank draft row regression `DEF-003`), enter symptom + duration, verify Case Sheet updates | Playwright (`vite preview` + `localhost:3000`) + `CS-003` | `PASS` |
| `FT-004` | Section-level template feedback submission with category selection and De-ID scan guard | Playwright (`vite preview`) + `INT-005` | `PASS` |
| `FT-005` | 90-Second Quick Note creation and lossless upgrade to Medicine Long Case preserving entered vitals | `INT-002` | `PASS` |
| `FT-006` | Cases List: Search, filter tabs (`All`, `Long`, `Short`, `Quick`, `Archived`), Sort, Duplicate (`(Copy)`), Archive, Restore, Delete | Playwright (`vite preview`) + `INT-002` | `PASS` |
| `FT-007` | De-ID confirmation modal opens before copy, closes on `Escape`, and restores keyboard focus to trigger button | Playwright (`vite preview`) | `PASS` |
| `FT-008` | Granular purpose-specific consents default un-ticked (`aria-checked="false"`), toggle to granted (`"true"`), and withdraw cleanly (`"false"`) | Playwright (`localhost:3000`) + `INT-004` | `PASS` |
| `FT-009` | Local JSON export (`casequill.local_export.v2`) and two-step local data clear | `INT-005` + `dexie-persistence.test.ts` | `PASS` |
| `FT-010` | Live remote user signup/login/logout & multi-device sync | No Supabase project provisioned | `BLOCKED` |
