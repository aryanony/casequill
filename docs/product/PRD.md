# CaseQuill — Product Requirements Anchor

**Single Source of Truth:** `CaseQuill_Final_Product_PRD_TechStack_AI_Architecture.md` (working title **CaseQuill**; provisional alternate **VivaTrellis** pending `D-01` trademark/domain clearance).

## Scope Summary (Phase 1 / Local-First MVP)
- **Audience:** Indian MBBS students, interns, junior residents, and clinicians documenting structured ward cases for learning, rounds, and viva presentations.
- **Core Rule — Manual Product Works 100% Without AI:** AI assistance is locked off at **Gate 0** across the entire MVP.
- **Clinical Fact Integrity:** Every clinical field explicitly tracks one of nine states: `present`, `negative`, `not_entered`, `not_asked`, `not_examined`, `not_available`, `not_applicable`, `needs_review`, and `conflicting`. Blank (`not_entered`) never defaults to negative or normal.
- **Deterministic Outputs:** Structured Case Sheet (screen + A4 print), source-only ISBAR handover draft (blank Assessment/Recommendation remain `Not entered`), and 30-second Viva Cue Card + timed presenter view.
- **Templates Implemented (Draft — Clinical Review Pending `D-03`):**
  1. `medicine.long_case` v1 (General Medicine Long Case)
  2. `medicine.short_case` v1 (General Medicine Short Case)
  3. `medicine.quick_note` v1 (90-Second Quick Note with lossless upgrade to Long Case)
- **Strict Non-Goals in MVP:** No diagnosis/differential generation, no prescriptions/dosages/triage/stability scores, no EHR/medico-legal archive claims, no patient photo uploads, no payments/billing, and no institutional admin browsing of student notes.

## Open Founder / Clinical / Legal Decisions
- `D-01` (brand, trademark & domain clearance)
- `D-02` (age eligibility model for 17-year-old 1st-year MBBS & legal approval)
- `D-03` (independent clinician approval of Medicine Long and Short templates)
- `D-04` (commercial AI provider & zero-retention contract — deferred; AI remains disabled under Gate 0)
- `D-05` (Supabase region `ap-south-1` Mumbai, hosting plan & infrastructure suitability)
- `D-06` (Indian legal & regulatory review including DPDP Act, Terms, Privacy, MDS classification, CERT-In)
- `D-07` (de-identification enforcement policy: hard block vs explicit second-step confirmation)
- `D-08` (workspace monorepo & local preview approach — **Approved Option A**)
- `D-11` (authentication provider configuration — Supabase Auth Google OAuth & Email Magic Link staging setup)
