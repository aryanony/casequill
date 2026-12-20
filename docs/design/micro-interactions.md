# CaseQuill — Micro-Interaction & Motion Standards

## 1. Philosophy
Motion in a clinical documentation tool exists strictly to confirm touch input, smooth orientation, and reduce cognitive surprise — never to distract a tired learner or slow down ward capture.

## 2. Timing & Easing Tokens (`/apps/app/src/styles/globals.css`)
- **Easing Curve:** `--cq-ease-standard: cubic-bezier(0.2, 0, 0, 1);`
- **Fast Tactile Feedback:** `--cq-duration-fast: 140ms;`
- **Panel / Modal Entrance:** `--cq-duration-base: 180ms;`
- **Maximum Allowed Duration:** `200ms` (zero slow cinematic transitions in workflow paths).

## 3. Compositor-Only Utilities
- `.cq-press`: Subtle `scale(0.98)` tactile depression on active press + fast color transition.
- `.cq-card-interactive`: Gentle `-1px` vertical lift and border clarification on pointer hover.
- `.cq-fade-in`: `180ms` opacity + `4px` upward reveal for popovers (`HelpTooltip`), `OnboardingGuideModal`, and `AdminApp` diagnostic notices.

All transitions animate strictly compositor-friendly properties (`transform`, `opacity`) and color states — never `width`, `height`, `top`, or `left`.

## 4. `prefers-reduced-motion` Safeguard
A global `@media (prefers-reduced-motion: reduce)` rule immediately collapses animation and transition durations to `0.01ms` and removes hover/active transforms so motion-sensitive users experience an instant, zero-vestibular-trigger interface.
