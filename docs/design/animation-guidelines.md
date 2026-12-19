# CaseQuill Animation & Motion Guidelines (Stage 15)

## 1. Motion Philosophy
Motion in CaseQuill serves comprehension—showing flow from unstructured bedside notes to an organized case sheet—while strictly avoiding slow theatrics or disorienting transitions.

## 2. Duration & Easing Budgets
- **Micro-interactions (hover lift, button press, switch thumb):** `120ms–180ms`, `cubic-bezier(0.22, 1, 0.36, 1)`
- **Dropdown & Popover reveal:** `150ms` opacity + subtle scale (`scale-[0.99]` -> `1`)
- **Splash Workflow Illustration (`CaseQuillWorkflowSvg`):** `950ms` auto-advance on first visit; instant `"Enter Study Desk"` dismiss button always visible from `t = 0ms`
- **Compositor-Only Properties:** All continuous or feedback animations restrict mutations to `transform`, `opacity`, and SVG `stroke-dashoffset`. No layout-thrashing width/height/top/left keyframe loops.

## 3. Splash & Loader Components (`packages/ui/src/SplashAndLoaders.tsx`)
- **`CaseQuillSplashScreen`:** Displays the original inline SVG workflow (`Unstructured clinical notes → Organized case sheet → Completeness review → Clear presentation`). Automatically marks session seen (`sessionStorage`), skips completely on deep links (`?surface=`, `?autostart=1`, `?nosplash=1`), and can be replayed via Settings or `?splash=1`.
- **`AppInitLoader`:** Compact non-blocking inline status pill when IndexedDB / workspace hydrates.
- **`RouteProgressBar`:** Subtle `2px` top surface-switch indicator triggered during cross-surface navigation.
- **`OfflineReconnectIndicator`:** High-contrast top banner surfacing immediate `"Offline mode — changes remain saved locally"` and brief `"Back online — ready to sync"` confirmation.
- **`SkeletonBlock` (`.cq-shimmer`):** Lightweight placeholder gradient sweep for slow network views.

## 4. `prefers-reduced-motion` Strict Enforcement
Under `@media (prefers-reduced-motion: reduce)` (`apps/app/src/styles/globals.css`):
- `.cq-shimmer`, `.cq-svg-flow`, and `.cq-splash-stage-*` animations are disabled (`animation: none !important`).
- Global transitions collapse to `0.01ms !important` so all states switch crisply without motion sickness triggers.
- `triggerPlatformHaptic()` suppresses visual pulse dispatches and hardware vibration when `prefers-reduced-motion: reduce` is active.
