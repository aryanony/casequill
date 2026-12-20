# CaseQuill — Responsive UX, Light/Dark, Offline & Accessibility Report (Stage 11)

**Verification Environment:** Headless Chromium via `playwright-cli` + `axe-core` WCAG 2.2 AA against live local server (`http://localhost:3000`).  
**Note:** Physical iPhone Safari & Android Chrome device installation tests remain **BLOCKED** pending hosted HTTPS staging deployment and physical hardware access.

---

## 1. 10-Viewport Horizontal Overflow Matrix

| Viewport Width | Device Class | Clinical App Overflow | Status |
| :--- | :--- | :--- | :--- |
| **320px** | Compact Android / iPhone SE | `0px` | PASS |
| **360px** | Standard Android Phone | `0px` | PASS |
| **390px** | iPhone 14 / 15 Portrait | `0px` | PASS |
| **430px** | iPhone Plus / Large Android | `0px` | PASS |
| **768px** | Tablet Portrait | `0px` | PASS |
| **820px** | iPad Air Portrait | `0px` | PASS |
| **1024px** | Small Laptop / iPad Landscape | `0px` | PASS |
| **1280px** | Standard Laptop | `0px` | PASS |
| **1440px** | Desktop Monitor | `0px` | PASS |
| **1920px** | Large Widescreen Desktop | `0px` | PASS |

Additional multi-surface checks:
- Public Website (`?surface=site`) at `1440px` & `390px`: **`0px` overflow** (`PASS`)
- Visual Knowledge Hub (`?surface=docs`) at `1440px`: **`0px` overflow** (`PASS`)
- Admin Control Centre (`?surface=admin`) at `1440px`: **`0px` overflow** (`PASS`)

---

## 2. WCAG 2.2 AA Automated Accessibility (`axe-core`)

| Surface & Mode | Violations | Console / Page Errors | Status |
| :--- | :--- | :--- | :--- |
| Clinical App — Ward Bright (Light) | `0` | `0` | PASS |
| Clinical App — Night Ward (Dark) | `0` | `0` | PASS |
| Public Website (`?surface=site`) | `0` | `0` | PASS |
| Visual Knowledge Hub (`?surface=docs`) | `0` | `0` | PASS |
| Admin Control Centre (`?surface=admin`) | `0` | `0` | PASS |
| System & Error States (`?surface=states`) | `0` | `0` | PASS |

---

## 3. Verified Interactive & Visual-Polish Checks
- **Above-the-Fold Mobile Ergonomics (`390px`):** Primary `Start Long Case`, `Short Case`, and `90-Sec Quick Note` CTAs sit immediately below the concise headline with zero text truncation and `>=44px` hitboxes (`PASS`).
- **Desktop Public Hero Alignment (`1440px`):** All 3 hero CTAs (`Open Clinical App`, `Try Practice Demo`, `Visual Help Hub`) align on one clean horizontal row with zero stacked header pills (`PASS`).
- **Optional 5-Step Illustrated Onboarding Tour:** Opens from Today / Topbar / Learn, advances cleanly, dismisses via `Skip` or `Escape`, never blocks initial app paint (`PASS`).
- **Illustrated Empty State:** `CasesListView` renders `CaseQuillIllustration` + primary & secondary CTAs instead of bare text (`PASS`).
- **Offline Reassurance:** Simulated browser offline mode displays calm `"Working offline — notes save on this phone"` guidance without console errors (`PASS`).
- **Zero-AI & Zero-Secret Bundle Scan:** `0` matches for `@google/genai`, `GEMINI_API_KEY`, or raw token prefixes in `dist/` (`PASS`).
