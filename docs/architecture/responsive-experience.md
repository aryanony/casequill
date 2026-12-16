# CaseQuill Responsive Multi-Device Experience Architecture (Stage 9A)

## 1. Design Philosophy
CaseQuill serves Indian medical students, interns, and doctors across bedside ward rounds (one-handed mobile phones), corridor study sessions (tablets), and late-night exam/viva preparation (desktop laptops and widescreen monitors). Rather than stretching a mobile layout to desktop width, Stage 9A implements a cohesive 3-tier responsive layout system while preserving the CaseQuill Stitch clinical token palette (`#0F6B66` teal, `#F7F9F8` ward canvas, `#FCFAF5` study paper, `#0B171D` night ward dark).

## 2. Breakpoint & Navigation Matrix

| Viewport Tier | Width Range | Navigation Chrome | Primary Layout Pattern |
| --- | --- | --- | --- |
| **Mobile** | `320px` – `767px` | Compact safe-area header + fixed 4-tab bottom nav (`Today`, `Cases`, `Learn`, `Account`); bottom nav hides inside focused `CaseWorkspace` | Single-column touch-first cards (`>= 44px` tap targets), `16px` mobile form inputs (prevents iOS Safari auto-zoom) |
| **Tablet** | `768px` – `1023px` | Collapsible left navigation rail (`76px` ↔ `228px`) + top app bar with global case search | Adaptive 2-column content grids & collapsible section navigation |
| **Desktop** | `1024px` – `1920px+` | Persistent collapsible sidebar (`248px` ↔ `76px`) + top application bar (global case jump search, Install App trigger, Quick `+ New Case`) | **Today:** 2-column workspace with sticky contextual status/template rail. **Cases:** Split-pane list + live selected-case inspector. **Case Workspace:** 3-column collapsible Capture (Section Rail + Form + Clinical Guardrails) + optional XL+ Live Deterministic Case Sheet split drawer |

## 3. Safe Areas & Dynamic Viewport Units
- Uses `.min-h-app-screen` (`min-height: 100vh; min-height: 100dvh`) in `apps/app/src/styles/globals.css` to avoid iOS Safari dynamic toolbar clipping.
- Applies `.safe-pt`, `.safe-pb`, and `.safe-px` backed by `env(safe-area-inset-*)` alongside `viewport-fit=cover` in `index.html`.

## 4. Clinical & Accessibility Invariants Preserved
- All 9 explicit fact states (`present`, `negative`, `not_asked`, `not_examined`, `not_available`, `not_applicable`, `not_entered`, `uncertain_needs_review`, `conflicting`) remain explicit across all breakpoints; blank fields never default to normal.
- Zero horizontal overflow (`0px`) verified across all 11 widths (`320`, `360`, `390`, `430`, `768`, `820`, `1024`, `1280`, `1366`, `1440`, `1920`) with `0` WCAG 2.1 AA `axe-core` violations.
