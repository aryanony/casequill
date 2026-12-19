# CaseQuill — Notification, Sound, Badge, Icon & Semantic Colour QA Report

## 1. Automated Verification Summary
- **TypeScript (`npm run typecheck`):** Passed (`0` errors across monorepo packages, web app, public website, and Admin Control Centre).
- **Unit, Security, Sync & Load Suite (`npm run test`):** `17` test files passed (`121` tests passed, `0` failed), including `tests/unit/stage16-notifications-sounds-colours.test.ts` (`6` tests):
  - Zero-clinical-text sanitization on notification title/body (`isPushNotificationCopySafe` / `sanitizeNotificationCopy`).
  - Quiet-hours wrap-around suppression across midnight (`22:00`–`07:00`) alongside urgent `error` and `security` priority override rules.
  - Per-category sound muting and Do Not Disturb (DND) playback suppression.
  - Read/unread filtering, mark-all-read, and badge counter clamping (`clampBadgeCount`).
  - Truthful Web Push VAPID capability disclosure (`available` only with browser APIs + configured VAPID key).
  - Accessibility contrast parity check for all `12` semantic category token pairs (`>= 4.5:1`).
- **Production Bundle (`npm run build`):** Passed cleanly (`vite build`, `dist/index.html` + chunked CSS/JS bundles).

## 2. Live Browser, Accessibility & Cross-Surface Verification (`http://127.0.0.1:3000`)
Verified with headless Chromium (Playwright) and injected `axe-core` automated audits after final accessibility refinements:

| Surface / State | Viewport | Console / Page Errors | Horizontal Overflow | `axe-core` Violations | Key Verified Flows |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Private App — Ward Bright (`theme-btn-ward`) | `1440×900` | `0` | `false` | `0` | Unread badge count (`2`), Notification Inbox Drawer open, DND toggle, Mark-all-read, Deep link to Account preferences, Sample Alert floating toast, Sound Library Web Audio preview (`success_confirm`), Retry Recovery queue action (`1` -> `0`) |
| Private App — Night Ward Dark (`theme-btn-dark`) | `1440×900` | `0` | `false` | `0` | Night-mode `--cq-*` semantic colour tokens, notification drawer & preference toggles contrast check |
| Private App — Mobile PWA (`theme-btn-ward`) | `390×844` | `0` | `false` | `0` | Touch target sizing on `mobile-notifications-btn` (`>= 36×36px`) and responsive drawer/account layout |
| Admin Control Centre (`?surface=admin`) | `1440×900` | `0` | `false` | `0` | Notifications & Visual Ops module (`admin-nav-notifications_ops`), clinical-text template rejection guard (`"Draft CQ-2026-09 patient"` blocked), failed delivery retry action (`fnotif_01` resolved `1` -> `0`) |
| Public Website (`?surface=site`, `reducedMotion: 'reduce'`) | `1440×900` & `390×844` | `0` | `false` (both) | `0` (both) | Semantic `StatusBadge` and card surface harmony under reduced motion preference |

## 3. Defects Detected & Resolved During Verification
1. **WCAG 2.5.3 `label-content-name-mismatch` on icon/shortcut triggers & `SelectDropdown`:**
   - Resolved by embedding `.sr-only` descriptive context inside `SelectDropdown` (`packages/ui/src/FormControls.tsx`), notification triggers (`desktop-notifications-btn`, `mobile-notifications-btn`), and Command Palette keycap button (`desktop-command-palette-btn`) so visible labels/values remain present in each control's accessible name.
2. **Heading Order (`heading-order`) in `WorkflowStrip`:**
   - Updated step card headings inside `packages/ui/src/DesignSystem.tsx` from `<h3>` to `<h2>` so section headings immediately follow page `<h1>` without skipping levels.
3. **Container Cold-Boot `bun install` Timeout:**
   - Diagnosed dev server startup hang caused by unconstrained socket concurrency during `bun install`; resolved and guarded with `/bunfig.toml` (`network-concurrency = 4`) and verified clean dev server restart (`HTTP 200` on port `3000`).

## 4. Honest Platform Capability Boundaries Preserved
- **In-App Sound Library:** Uses Web Audio API synthesized cues inside active browser sessions; OS lock-screen audio remains controlled by the host OS.
- **Web Push & App Badge API:** Browser API support (`Notification`, `PushManager`, `navigator.setAppBadge`) is verified dynamically at runtime; remote Web Push delivery remains transparently marked inactive without server VAPID keys.
- **Clinical Privacy Isolation:** Notification templates, local inbox entries, floating banners, and Admin diagnostic logs enforce zero patient identifiers and zero synthetic case references (`CQ-*`).
