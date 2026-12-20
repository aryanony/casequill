# Clinical Safety & Data Integrity Test Report (`docs/qa/clinical-safety-tests.md`)

**Suite:** `tests/unit/clinical-safety.test.ts`, `tests/unit/composer.test.ts`, `tests/unit/domain.test.ts`  
**Execution Command:** `npm run test:unit` (23 unit tests executed; **23/23 `PASS`**)

| Test ID | Clinical Safety Invariant | Verified Outcome | Status |
|---|---|---|---|
| `CS-001` | All 9 explicit fact states (`present`, `negative`, `not_entered`, `not_asked`, `not_examined`, `not_available`, `not_applicable`, `needs_review`, `conflicting`) render 9 distinct labels; empty fields strictly render `Not entered` and never `"normal"`, `"WNL"`, or `"negative"` | Verified across full Long Case compose + plain text | `PASS` |
| `CS-002` | `medicine.short_case` v1 & `CQ-SYN2-S` enforce `Draft template — clinical review pending` and `SYNTHETIC — NOT A REAL PATIENT` | Verified in schema parse, Case Sheet, plain text, and Viva Cue Card | `PASS` |
| `CS-003` | Blank draft complaint/investigation repeater rows (`DEF-003` regression) do not throw or render fabricated empty bullets | Validates cleanly in `CaseFactSchema` and renders `Not entered` | `PASS` |
| `CS-004` | Zero fabricated diagnoses, differentials, prescriptions, dosages, triage, urgency, or stability scores across Long, Short, and Quick Notes; blank ISBAR Assessment & Request stay `Not entered` | Verified across all 3 templates and all output composers | `PASS` |
| `CS-005` | Simultaneous 9-state handling, Devanagari/Unicode clinical terms (`साँस फूलना`), and neutral flagging of `conflicting` and `needs_review` items in `evaluateCompleteness` | All 9 states preserved; conflicting & needs_review grouped neutrally | `PASS` |
| `CS-006` | 200-character max title enforcement | 200 chars accepted; 201 chars rejected by `LocalCaseRecordSchema` | `PASS` |
| `CS-007` | Local De-ID pattern scanner detects synthetic mobile numbers, ABHA IDs, UHID/MRN, email, and name labels without silently mutating user text; clean synthetic sample produces 0 false positives | Verified non-mutating scan and 0 false positives on `CQ-SYN1-M` | `PASS` |
| `CS-008` | Non-identifying `caseRef` generator avoids collisions across 180 generated references (`CQ-XXXX-[MSQ]`) | 180/180 unique valid refs | `PASS` |
| `CS-009` | Zero AI imports or runtime calls (Gate 0) | `ARC-004` + `dist/` grep scan confirm 0 `@google/genai` references | `PASS` |
| `CS-010` | Formal clinical sign-off of template wording and field coverage by qualified General Medicine physician (`D-03`) | Pending human clinician review | `BLOCKED` |
