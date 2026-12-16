# CaseQuill — Usability & Cognitive Walkthrough Audit

> **Honest Methodology Disclosure (Mandatory):**  
> This audit is a **Simulated Internal Heuristic Review and Cognitive Walkthrough** conducted by engineering & UX review against WCAG 2.2 AA and Nielsen's 10 Usability Heuristics. It is **NOT** real-user usability testing with external human participants. Real student, intern, and faculty UAT on physical Android and iPhone devices remains **BLOCKED** pending external staging deployment and formal pilot recruitment.

---

## 1. Simulated User Profiles Reviewed (8 Profiles)

| # | Simulated Persona | Key Friction Found Before Upgrade | Resolution Implemented in Stage 11 | Heuristic Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **First-year clinical MBBS student (new to software)** | Unsure where to begin on Today screen; technical jargon (`Local-First`, `IndexedDB`, `Queued Ops`) caused hesitation | Added 4-step `WorkflowStrip`, optional illustrated `Quick 1-Min Tour`, and plain-language labels (`Saved on this phone`, `Waiting to sync`) | PASS (Simulated) |
| 2 | **Busy CRRI Intern during ward rounds (one-handed mobile)** | Icon-only case row actions (`Copy`, `Archive`, `Delete`) required guessing on small screens | Paired every row action icon with concise text labels (`Copy`, `Archive`, `Restore`, `Delete`) + `>=44px` tap targets | PASS (Simulated) |
| 3 | **Tired night-duty learner (Dark Mode)** | Needed consistent semantic status contrast in Night Ward Dark | Added full `.dark` semantic CSS custom properties (`--cq-success`, `--cq-warning`, `--cq-error`, etc.) bound via `@custom-variant dark` | PASS (Simulated) |
| 4 | **Low-digital-literacy first-time visitor on Public Site** | Stacked header pills & dense technical hero copy slowed comprehension | Streamlined top bar to 6 crisp links, replaced stacked pills with clean text metadata, added 4-step workflow strip & illustration | PASS (Simulated) |
| 5 | **Learner inside zero-signal hospital basement** | Worried whether browser reload or signal loss deletes drafts | Calm offline reassurance banner (`Working offline — notes save on this phone`) + illustrated error recovery cards | PASS (Simulated) |
| 6 | **Learner unfamiliar with ISBAR or Readiness tabs** | Abbreviations (`ISBAR`, `Readiness`) lacked inline explanations inside the workspace | Added accessible `HelpTooltip` popovers (`Tab guide`, `What is a Practice Sample?`, `Why this matters`) with Escape dismissal | PASS (Simulated) |
| 7 | **Non-engineer Operations/Clinical Reviewer in Admin** | Raw error strings (`403 CLINICAL_REVIEWER_REQUIRED`, `SUPABASE_CONNECTION_FAILED`) felt intimidating | Built `translateAdminErrorToPlainLanguage()` rendering plain-English headline, explanation, next step + expandable `<details>` for technical code | PASS (Simulated) |
| 8 | **Keyboard / screen-reader & reduced-motion user** | Needed verified landmark hierarchy, dialog semantics, and zero motion discomfort | Enforced `role="dialog"`, `aria-modal`, `aria-expanded`, `:focus-visible` rings, and `@media (prefers-reduced-motion: reduce)` | PASS (Automated `axe-core` + Simulated) |

---

## 2. Core User Tasks Walkthrough (13 Tasks)

| # | Task | Primary Surface | Measured Flow | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Understand what CaseQuill does within 5 seconds | Public Site `/` | Plain-English hero + 4 Safety Promises + 4-Step Workflow Strip | PASS |
| 2 | Open optional guided first-use tour without blocking work | Clinical App (`Today` / Topbar / `Learn`) | Click `Quick 1-Min Tour` → 5 illustrated steps → `Skip` / `Next` / `Try Sample` | PASS |
| 3 | Explore ready-made Practice Case (`CQ-SYN1-M`) | `Today` → `CaseWorkspace` | 1 click (`Explore Sample Case`) → full Case Sheet, Readiness, ISBAR, Viva | PASS |
| 4 | Start a new Medicine Long Case, Short Case, or Quick Note | `Today` / `Cases` / Topbar | 1 click → instant local draft creation with `Saved locally` indicator | PASS |
| 5 | Record explicit clinical findings (9 states, zero assumed normals) | `CaptureSectionView` | Tap explicit chip (`Present`, `Pertinent Negative`, `Not Examined`, etc.) | PASS |
| 6 | Inspect open gaps neutrally without punitive grades | `CompletenessView` (`Readiness`) | Clear gap list with direct jump-to-field links + `Tab guide` tooltip | PASS |
| 7 | View Case Sheet, source-only ISBAR, and Viva Cue Cards | `CaseWorkspace` tabs | Deterministic zero-AI rendering with 3/7/15-min rehearsal timers | PASS |
| 8 | Copy or print safely with De-ID protection | `ExportView` + `DeIdConfirmModal` | Mandatory De-ID scanner warns/blocks patient names, phones, UHIDs | PASS |
| 9 | Handle empty Cases list confidently | `CasesListView` | Illustrated `EmptyState` with primary `Start a New Long Case` & secondary `Explore Practice Sample` CTAs | PASS |
| 10 | Submit product feedback without accidental patient identifiers | `LearnView` | Real-time identifier guard displays plain-English warning (`Please check this field`) | PASS |
| 11 | Continue working offline & inspect system error recovery | Offline mode + `?surface=states` | Reassuring offline notice + illustrated HTTP 400–503 / 409 conflict cards | PASS |
| 12 | Find visual beginner help guides & glossary | Knowledge Hub (`?surface=docs`) | Role paths + instant search + illustrated 3-layer articles + glossary | PASS |
| 13 | Understand Admin restrictions & health alerts without engineering training | Admin (`?surface=admin`) | Plain-English notice translation + expandable technical details + `What can Admins see?` tooltip | PASS |

---

## 3. Known Remaining Real-World Validation Gates (Honest Status)
- **Physical Device UAT (Android Chrome + iPhone Safari Home Screen PWA):** `BLOCKED` (requires physical phones & hosted HTTPS staging URL).
- **Real Human Usability Testing (5+ MBBS students & 3+ CRRI interns):** `BLOCKED` (pending external staging pilot).
- **Clinical Template Sign-Off (`D-03`) & Indian Legal Counsel Review (`D-01`, `D-02`, `D-06`, `D-13`):** `BLOCKED` (external clinical & legal gates).
