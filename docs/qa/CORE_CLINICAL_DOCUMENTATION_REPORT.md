# Core Clinical Documentation System — QA & Readiness Report

**Date:** 2026-12-19  
**Product:** CaseQuill (Zero-AI, Local-First Clinical Documentation Workspace)  
**Scope:** Department-wise templates, reusable smart input controls, deterministic conditional rules, 4-tier completeness & pre-export Review screen, multi-profile deterministic report composer with real file exports, and read-only Admin Clinical Templates registry.

---

## 1. Existing Product Audit & Preserved Architecture

- **Zero-AI Guardrail (Gate 0):** Verified preserved across all packages and apps (`@google/genai` remains absent). Zero automated diagnoses, risk scoring, triage, percentiles, or treatment recommendations were introduced.
- **9 Exact Clinical Fact States Preserved:** `present`, `negative`, `not_entered`, `not_asked`, `not_available`, `not_applicable`, `not_examined`, `needs_review`, `conflicting`. Blank inputs never silently convert to normal or negative.
- **Backwards-Compatible Data Model:** `CaseTypeSchema` (`'long' | 'short' | 'quick'`) remained unchanged so existing IndexedDB records and v1 JSON templates continue loading without migration risk. Optional schema extensions added support for 8 new smart input types, field importance tiers, deterministic conditional rules, report profile IDs, export formats, extended case types, and department catalogue entries.
- **Privacy & De-Identification:** Existing de-identification warning banners and clipboard/export gating remain active. Sensitive sections (OBGYN menstrual/obstetric, Psychiatry MSE/safety notes) remain strictly optional and display explicit sensitivity notices.
- **Admin Isolation:** The Admin Clinical Templates registry exposes read-only template metadata only, with zero access to private user case content.

---

## 2. Department & Case Template Catalogue

**Summary:** **9 published departments**, **13 schema-validated templates** (151 total fields across 64 sections), and **11 planned specialties** honestly marked `planned` (`templateIds: []`). All templates remain `draft` or `review_pending` — none claim clinician approval.

### Published Departments & Templates (9 Departments · 13 Templates)

| Department | Template ID | Template Name | Sections | Fields | Review Status | Sensitive Fields / Notes |
| --- | --- | --- | ---: | ---: | --- | --- |
| General Medicine | `medicine.long_case` | Medicine Long Case | 8 | 24 | `review_pending` | No |
| General Medicine | `medicine.short_case` | Medicine Short Case | 3 | 11 | `draft` | No |
| General Medicine | `medicine.quick_note` | 90-Second Quick Note | 1 | 5 | `review_pending` | No |
| General Surgery | `surgery.long_case` | Surgery Long Case | 8 | 18 | `review_pending` | No (swelling & ulcer conditional fields) |
| General Surgery | `surgery.short_case` | Surgery Short Case | 3 | 5 | `review_pending` | No |
| Obstetrics & Gynaecology | `obgyn.obstetric_case` | Obstetric Case | 7 | 15 | `review_pending` | Yes — menstrual/obstetric/antenatal optional |
| Obstetrics & Gynaecology | `obgyn.gynaecology_case` | Gynaecology Case | 4 | 6 | `review_pending` | Yes — sensitive fields optional |
| Paediatrics | `paediatrics.long_case` | Paediatric Long Case | 8 | 15 | `review_pending` | No (manual measurements only; no percentiles) |
| Orthopaedics | `orthopaedics.trauma_case` | Orthopaedic & Trauma Case | 6 | 12 | `review_pending` | No (trauma mechanism conditional field) |
| Psychiatry | `psychiatry.mse_case` | Psychiatry & MSE Case | 4 | 11 | `review_pending` | Yes — zero automated risk scores or diagnoses |
| ENT (Otorhinolaryngology) | `ent.short_case` | ENT Focused Case | 3 | 7 | `review_pending` | No |
| Ophthalmology | `ophthalmology.short_case` | Ophthalmology Focused Case | 3 | 7 | `review_pending` | No (manual visual acuity entries only) |
| Dermatology | `dermatology.short_case` | Dermatology Skin Case | 3 | 5 | `review_pending` | No (text-only; no photo uploads) |

### Planned Specialties (Not Yet Published — 11)

Cardiology, Respiratory Medicine, Neurology, Emergency Medicine, Anaesthesiology, Urology, Oncology, Nephrology, Gastroenterology, Endocrinology, Dentistry.  
All appear locked with `status: 'planned'` and empty `templateIds: []` in both the Department Picker and the Admin Template Registry.

---

## 3. Smart Inputs, Conditional Rules & Completeness Engine

- **Reusable Smart Input Controls** (`CaptureSectionView.tsx`): Added `segmented`, `laterality`, `radio_cards`, `multi_chips`, `region_select`, `select`, `date`, and `duration`, alongside existing text, textarea, number, `fact_sign`, `complaints_list`, and `investigations_list` inputs. All preserve `min-h-[44px]` touch targets and existing Deep Clinical Teal styling.
- **Deterministic Conditional Visibility:** Implemented via `isFieldConditionMet` in `@casequill/domain`:
  - **General Surgery (`surgery.long_case`):** Selecting `Swelling / Lump` reveals *Swelling progression details*; selecting `Ulcer / Wound / Sinus` reveals *Ulcer / wound discharge & duration details*.
  - **Orthopaedics (`orthopaedics.trauma_case`):** Selecting `Yes — trauma/injury` reveals *Mechanism of injury*.
  - Hidden conditional fields are excluded from active completeness totals and counted in `skippedConditionalFields`.
- **4-Tier Completeness & Pre-Export Review (`CompletenessView.tsx`):**
  - Displays Case Overview (department, template, version, case reference, saved timestamp).
  - Honest verdict banner reflecting essential gaps and recommended items awaiting review.
  - 4 classification tiles: *Essential Blank*, *Important Review*, *Optional Open*, and *Explicitly Unstated*.
  - 5 section status badges (`complete`, `partially_complete`, `needs_attention`, `not_started`, `not_applicable`) with clickable jump-to-field actions and acknowledgement control.
- **Department Picker Polish:** Updated `DepartmentCaseModal.tsx` to singularize section and field counts (`1 section · 5 fields` on *90-Second Quick Note*).

---

## 4. Report Profiles & Export Format Support Matrix

Deterministic report composition in `@casequill/composer` supports 7 selectable profiles (`full_case_sheet`, `concise_summary`, `history_only`, `examination_only`, `investigations_only`, `isbar_handover`, `blank_template`), toggles for blank optional fields and explicit fact-state labels, A4/Letter layout selection, and live preview before export.

| Format | Status | Implementation Notes |
| --- | --- | --- |
| Plain Text (`.txt`) | Implemented | Real client-side Blob download via `formatReportPlainText` & `buildSafeExportFilename`. |
| Markdown (`.md`) | Implemented | Real client-side Blob download via `formatCaseSheetMarkdown`. |
| JSON (`.json`) | Implemented | Real client-side Blob download via `formatCaseSheetJson`. |
| CSV (`.csv`) | Implemented | Real client-side Blob download via `formatCaseSheetCsv` with formula-injection neutralization. |
| Standalone HTML (`.html`) | Implemented | XSS-escaped A4/Letter printable HTML via `formatCaseSheetPrintHtml`. |
| Print / Save as PDF | Implemented | Browser print dialog targeting standalone formatted layout. |
| Clipboard Copy Cards | Implemented | De-identification-gated copy cards (`min-h-[92px]` preserved). |
| Native Word (`.docx`) | **Not Enabled** | Explicitly disclosed in the Export UI; no fake `.docx` download or renamed HTML/TXT file is offered. |

---

## 5. Honest Verification Ledger

| Check | Status | Evidence / Result |
| --- | --- | --- |
| Production Build (`compile_applet`) | PASS | `Build succeeded - the applet is compiled` (after final pluralization edit) |
| TypeScript Check (`lint_applet` / `tsc --noEmit`) | PASS | 0 errors (after final pluralization edit) |
| Vitest Suite (`npx vitest run`) | PASS | 31/31 test files, 181/181 tests passed (including `department-templates-matrix.test.ts` and updated `dexie-v2-lifecycle.test.ts`) |
| Node Config Tests (`packages/config/src/*.test.ts`) | PASS | 11/11 tests passed |
| Template Schema Audit (13 templates) | PASS | Verified exact section/field counts, `draft`/`review_pending` states, and sensitive flags via `tsx` runtime check |
| Live Browser Walkthrough (Playwright Desktop + Mobile 390px) | PASS | Verified 9 departments, Orthopaedics conditional reveal (`mechanismHiddenBefore: true`, `mechanismShownAfter: true`), Review verdict banner, live Export preview, `consoleErrorCount: 0`, mobile `390/390` (`hasOverflowX: false`). Note: re-screenshot after the 1-line `"1 section"` pluralization fix was not re-run. |
| Formal Clinician Template Sign-Off | BLOCKED | Seed templates are intentionally `draft` / `review_pending`; requires qualified medical faculty review before clinical deployment. |
| Native `.docx` Binary Export | NOT IMPLEMENTED | Explicitly marked unavailable in Export Centre. |
| Physical Mobile / Tablet Device QA | BLOCKED | Verified in headless Chromium 390px viewport only; real iOS/Android hardware touch & print testing pending. |
