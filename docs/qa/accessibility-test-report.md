# Accessibility & Responsive Test Report (`docs/qa/accessibility-test-report.md`)

**Standard Tested:** WCAG 2.2 AA (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) via `axe-core` v4.14.1 in headless Chromium against production build (`vite preview --port 4173`).

## Automated `axe-core` WCAG 2.2 AA Results

| View / State | Violations | Status |
|---|---|---|
| Today Home (Ward Bright Light) | **0** | `PASS` |
| Case Capture Workspace (Medicine Short Case + Section Feedback) | **0** | `PASS` |
| Deterministic Case Sheet | **0** | `PASS` |
| Cases List (Active & Archived Tabs) | **0** | `PASS` |
| Account & Privacy (Night Ward Dark Mode) | **0** | `PASS` |

## Responsive Viewport Overflow Audit (`0px` Overflow Required)

| Viewport | Horizontal Overflow | Notes | Status |
|---|---|---|---|
| `360 × 800` (Compact Android) | `0px` | Stacked cards, mobile bottom nav visible | `PASS` |
| `390 × 844` (Modern Mobile) | `0px` | Full-page screenshot visually verified | `PASS` |
| `768 × 1024` (Tablet Portrait) | `0px` | Clean responsive grid | `PASS` |
| `1024 × 768` (Tablet Landscape / Split Threshold) | `0px` | Desktop sidebar + split-view active | `PASS` |
| `1280 × 800` (Laptop) | `0px` | Live Case Sheet split-view visually verified | `PASS` |
| `1440 × 900` (Desktop) | `0px` | Clean max-width container | `PASS` |

## Keyboard, Focus & Print Verification
- **Modal Keyboard & Focus Restoration (`DEF-007`):** Opening `DeIdConfirmModal` from `export-copy-plain-btn`, pressing `Escape`, closes the dialog and restores `document.activeElement` directly to `export-copy-plain-btn` (`PASS`).
- **A4 Print Layout (`@media print` at `794 × 1123`):** App header/navigation completely hidden (`headerHidden: true`), `0px` horizontal overflow, clean section dividers, entered complaints and `Not entered` gaps legible, disclaimer preserved at footer (`PASS` — visually verified via screenshot).
- **Screen-Reader Live AT Testing (VoiceOver / NVDA / TalkBack):** `BLOCKED` in headless Linux container; requires manual verification on physical iOS/Android/Windows/macOS devices before launch.
