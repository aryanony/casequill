# CaseQuill Cross-Platform & iOS PWA Architecture (Stage 9B)

## 1. Platform Capabilities & Honest Constraints
CaseQuill operates as a local-first, offline-capable Progressive Web App backed by Dexie/IndexedDB (`apps/app/src/lib/dexie-db.ts`) and a conservative static-shell Service Worker (`public/sw.js`, cache `casequill-static-v3`).

| Capability | iPhone / iPad Safari | Android Chromium | Desktop Chrome / Edge / macOS Safari |
| --- | --- | --- | --- |
| **Offline Static Shell** | Service Worker v3 + IndexedDB | Service Worker v3 + IndexedDB | Service Worker v3 + IndexedDB |
| **Installation Flow** | Manual 5-step Safari `Share -> Add to Home Screen` guide (`PwaInstallGuideModal`); subtle dismissible hint ONLY on 2nd+ visit | Native `beforeinstallprompt` + fallback guide | Native install prompt (Chrome/Edge) or macOS Safari `Add to Dock` guide |
| **Standalone Detection** | `display-mode: standalone` & `navigator.standalone === true` | `display-mode: standalone` | `display-mode: standalone` / `window-controls-overlay` |
| **Background Sync** | **Not relied upon** (`supportsBackgroundSync: false`). Uses foreground `visibilitychange` + `online` triggers | Foreground + reconnect triggers | Foreground + reconnect triggers |
| **Storage Isolation** | Explicit warning that Safari tab and Home Screen Web App maintain separate local storage & sessions | Shared Chromium origin storage | Shared origin storage |
| **Optional Notifications** | Requires Home Screen install + explicit opt-in + backend VAPID keys | Requires explicit opt-in + backend VAPID keys | Requires explicit opt-in + backend VAPID keys |

## 2. Manifest & Meta Configuration
- `public/manifest.webmanifest`: stable `id: "/casequill-pwa-v1"`, `display_override: ["window-controls-overlay", "standalone"]`, `orientation: "any"`, separate `any` and `maskable` icon entries, and 3 quick-action `shortcuts` (`?action=new-long`, `?action=new-quick`, `?tab=cases`).
- `index.html`: `viewport-fit=cover`, light/dark `theme-color` media tags, `apple-touch-icon` (`180x180`), `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, and `format-detection: telephone=no`.

## 3. Service Worker Privacy & Safe Update Boundaries
- `public/sw.js` (`casequill-static-v3`) strictly excludes `/api/*`, `/auth/*`, authenticated `Authorization`/`Cookie` requests, and responses with `Cache-Control: no-store` or `private`.
- Never forces a page reload during active clinical capture. `useServiceWorkerUpdate.ts` detects waiting workers and exposes a non-blocking banner that sends `SKIP_WAITING` only upon explicit user action when no unsaved active capture is interrupted.

## 4. Zero-Clinical-Text Notification & Storage Policies
- `apps/app/src/lib/notifications.ts` exposes strictly allowlisted generic product copy (`sync_reminder`, `app_update`, `study_reminder`). Patient names, diagnoses, vitals, and case text can never enter notification payloads.
- `AccountPrivacyView.tsx` surfaces `navigator.storage.estimate()` / `persist()` telemetry while reiterating that browser storage is not a medical archive or guaranteed permanent backup.
