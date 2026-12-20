# CaseQuill Device & Interaction Test Report (Stage 15)

## 1. Automated Unit & Integration Tests (`npm run test`)
- **Total Passing:** **16 test files / 115 Vitest tests passing** (`tsc --noEmit` 0 errors, `vite build` clean).
- **Stage 15 Suite (`tests/unit/stage15-ui-haptics-splash.test.ts` — 7 tests):**
  - Adaptive haptic capability detection across Android Chromium (`android_web_vibrate`), iOS/iPadOS Safari including desktop-mode `MacIntel` + `maxTouchPoints > 1` (`ios_visual_only`, never fakes vibration), and Desktop fallback (`browser_visual_only`).
  - Guardrails & cooldowns: enforces `hapticsEnabled`, `prefersReducedMotion`, `55ms` global throttle, and `110ms` per-event cooldown.
  - `computeDropdownPlacement()`: downward opening when room permits, automatic upward flip near viewport bottom (`736px`/`844px`), and horizontal clamping inside `320px` mobile viewports.
  - `clampSliderValue()` / `computeSliderPercent()` step accuracy and `shouldShowInitialSplash()` deep-link / `?autostart=1` / `?splash=1` rules.

## 2. Live 9-Viewport Verification (`playwright-cli`, Chromium)
All **9 required viewports** passed with zero horizontal overflow (`scrollWidth - innerWidth <= 1`):
- `320x640` — PASS (including searchable `docs-category-select` clamped inside `12px` margins)
- `360x800` — PASS
- `390x844` — PASS (including `axe-core` WCAG 2.2 AA: **0 violations**)
- `430x932` — PASS
- `768x1024` — PASS
- `1024x768` — PASS
- `1280x800` — PASS (including Admin `admin-preview-role-select` `SelectDropdown`)
- `1440x900` — PASS (Light & Night Ward Dark `axe-core` WCAG 2.2 AA: **0 violations**)
- `1920x1080` — PASS

## 3. End-to-End Interactive Control Verification
- **Collision-Aware `SelectDropdown`:** Verified on Clinical Cases (`cases-sort-select` + `ArrowDown`/`Enter`), Knowledge Hub `320px` (`docs-category-select`), and Admin Control Centre (`admin-preview-role-select`).
- **Precision `RangeSlider`:** Verified `10min` milestone button and `+` step button updating live timer & readout to `11 min` cleanly.
- **Splash & Connectivity States:** Verified manual instant dismiss (`?splash=1`), replay & automatic completion (`account-replay-splash-btn`), and offline transition banner (`OfflineReconnectIndicator`).
- **Haptic Capability Display:** Verified truthful visual/capability diagnostic messaging (`account-test-haptic-btn` → `account-haptic-test-note`).
