# CaseQuill Adaptive Haptic Feedback Matrix (Stage 15)

## 1. Platform Truthfulness Policy
CaseQuill **never fabricates haptic capabilities**.
- **Android Chromium (`android_web_vibrate`):** Uses `navigator.vibrate(pattern)` only when enabled by the user, permitted by the browser, not throttled, and not overridden by `prefers-reduced-motion`.
- **iPhone / iPad Safari & Home Screen PWAs (`ios_visual_only`):** Apple WebKit does not expose the Web Vibration API to web applications or standalone PWAs. CaseQuill explicitly detects iOS/iPadOS (including desktop-mode iPad Safari via `MacIntel` + `maxTouchPoints > 1`), displays *"iPhone / iPad Visual Feedback (iOS Safari has no Web Vibration API)"*, and uses crisp visual transitions instead.
- **Desktop / Laptops (`browser_visual_only`):** Uses visual micro-confirmations without claiming hardware tactile output.

## 2. Semantic Event Matrix (`packages/ui/src/haptics.ts`)

| Event Token | Duration / Pattern (ms) | Triggered Actions | Routine Typing / Autosave? |
| :--- | :--- | :--- | :--- |
| `selection` | `8ms` | Selecting dropdown option, switching sort/filter | **No** |
| `toggle` | `12ms` | Changing `ToggleSwitch` preference | **No** |
| `slider_milestone` | `10ms` | Reaching `RangeSlider` milestone tick (`3 / 7 / 10 / 15 min`) | **No** |
| `save_success` | `[10, 28, 14]` | Explicit `Save` / milestone completion | **No** (never on background autosave) |
| `action_complete` | `[12, 24, 18]` | Completing Viva rehearsal step or copying output | **No** |
| `sync_complete` | `[10, 22, 14]` | Explicit sync completion | **No** |
| `important_confirm` | `[16, 32, 20]` | High-stakes clinical confirmation | **No** |
| `warning` | `[22, 36, 22]` | Identifier warning / validation caution | **No** |
| `error` | `[28, 40, 28, 40, 28]` | Failed validation or blocked action | **No** |

## 3. Guardrails & Throttling
- **Minimum Global Interval:** `55ms` across all events to prevent buzz loops.
- **Minimum Same-Event Cooldown:** `110ms` to prevent rapid slider drag spam.
- **User Control:** Accessible `<ToggleSwitch>` (`account-toggle-haptics` and `toggle-haptics`) persists immediately to `localStorage` (`casequill_interaction_prefs_v1`).
- **Accessibility Override:** Automatically yields to `prefers-reduced-motion: reduce`.
