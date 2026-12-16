# Privacy & Data Minimization Test Report (`docs/qa/privacy-test-report.md`)

| Check ID | Privacy / DPDP Requirement | Verification Evidence | Status |
|---|---|---|---|
| `PRV-001` | Prominent first-screen notice: do not enter patient identifiers; browser storage is not a medical archive or guaranteed backup | Verified in `TodayView.tsx` (`data-testid="privacy-storage-notice"`) & Screenshot 1–2 | `PASS` |
| `PRV-002` | Synthetic sample cases clearly marked `SYNTHETIC — NOT A REAL PATIENT`; zero real patient data anywhere in repo, fixtures, or tests | Verified across `synthetic-cases.json`, `TodayView`, `CaptureSectionView`, and all test files | `PASS` |
| `PRV-003` | De-identification confirmation modal required before copying plain text, WhatsApp text, or ISBAR, with local pattern warning | Verified in `ExportView.tsx`, `IsbarView.tsx`, `DeIdConfirmModal.tsx`, `CS-007`, Playwright E2E | `PASS` |
| `PRV-004` | Section-level template feedback blocks submission if De-ID scanner detects likely identifier | Verified in `CaptureSectionView.tsx` (`feedbackDeIdScan.hasLikelyIdentifiers`) | `PASS` |
| `PRV-005` | Optional consents default un-ticked (`aria-checked="false"`), never bundled, and independently revocable with withdrawal timestamp | Verified in `INT-004` and live Playwright switch toggle test | `PASS` |
| `PRV-006` | Portable user JSON export and two-step shared-device local wipe | Verified in `INT-005` and `AccountPrivacyView.tsx` | `PASS` |
| `PRV-007` | Zero clinical text or raw user IDs written to structured API logs | Verified in `SEC-005` logger spy assertion | `PASS` |
| `PRV-008` | Private API & app surfaces exclude search engine indexing (`X-Robots-Tag: noindex, nofollow`; `robots.txt` disallow `/api/`, `/app/`) | Verified in `SEC-005` & `ARC-003` | `PASS` |
| `PRV-009` | Indian legal counsel sign-off on DPDP Act notices, consent wording, and retention schedule (`D-02`, `D-06`) | Pending human legal review | `BLOCKED` |
