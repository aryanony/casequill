# CaseQuill Internal Legal Approval Checklist, Data Inventory & Subprocessor Register

> **STATUS: DRAFT — PENDING QUALIFIED INDIAN LEGAL COUNSEL SIGN-OFF.**  
> **NEVER** remove draft banners or publish to the Indian public until every `PENDING HUMAN APPROVAL` gate below is signed off.

## 1. Data & Storage Inventory (Honest Current State)

| Data Category | Storage Location | Contains Real Patient PHI? | Retention / Erasure | Legal Gate |
| :--- | :--- | :--- | :--- | :--- |
| Local Clinical Drafts | Browser IndexedDB (`Dexie`) | Prohibited by policy + De-ID gate | User-controlled JSON export & instant local wipe | `D-07` |
| UI Preferences (`theme`, hint flag) | Browser `localStorage` | No | Cleared with browser data | Ready |
| Optional Consent Decisions | Browser IndexedDB (cloud pending) | No | Default OFF; revocable anytime | `D-06` |
| Section & General Feedback | Browser IndexedDB (cloud pending) | Blocked by De-ID regex | User-initiated; de-identified | `D-06` |
| Cloud Account & Synced Cases | **Not live** (Planned Supabase Mumbai) | Prohibited | Planned owner RLS delete + erasure flow | `D-02`, `D-05`, `D-11` |
| Admin Audit Logs | Local preview (Planned `0002` table) | Strictly No (metadata only) | Append-only governance log | `D-13` |

## 2. Planned Subprocessor Register (Pre-Launch)

| Vendor | Planned Role | Planned Region | DPA / Sign-Off Status |
| :--- | :--- | :--- | :--- |
| Supabase | PostgreSQL + Auth + RLS | Mumbai (`ap-south-1`) target | `PENDING HUMAN APPROVAL` (`D-05`, `D-11`) |
| Vercel (or equivalent) | Static Site & PWA Hosting | Global Edge / India PoPs | `PENDING HUMAN APPROVAL` (`D-05`) |
| AI / LLM Providers | **NONE (Gate 0 Disabled)** | N/A | **Locked Off (`D-04`)** |

## 3. Mandatory Pre-Launch Legal Sign-Off Checklist
- [ ] **D-01:** Legal entity incorporation, brand trademark search (`CaseQuill` vs `VivaTrellis`), and production domain ownership verified.
- [ ] **D-02:** Indian counsel sign-off on 17-year-old 1st-year MBBS student eligibility / DPDP child-consent boundary before enabling `VITE_PERSONALIZED_AUTH_ENABLED`.
- [ ] **D-03:** Qualified Indian General Medicine faculty clinical review & independent sign-off on Draft v1 templates.
- [ ] **D-06:** Indian counsel review & execution of Privacy Policy, Terms of Service, Acceptable Use, Data Handling/Cookies, Clinical Safety Disclaimer, and Grievance Officer appointment (replacing all `[PENDING ...]` placeholders).
- [ ] **D-07:** Founder/Privacy decision on hard-block vs explicit second-step De-ID export confirmation.
- [ ] **D-13:** Founder/Security sign-off on Admin Control Centre isolation and additive migration `0002`.
