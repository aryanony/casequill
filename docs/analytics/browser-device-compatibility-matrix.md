# CaseQuill — Cross-Platform Browser & Device Compatibility Matrix

## 1. Detection Methodology (Zero Covert Fingerprinting)
CaseQuill uses standard Web API feature detection and compatible User-Agent Client Hints (`navigator.userAgentData` where available) in `apps/app/src/lib/device-intelligence.ts`.

**Strictly Prohibited Techniques:**
- Canvas / WebGL / AudioContext fingerprinting
- Font enumeration
- Persistent hardware or cross-site tracking IDs
- Automatic or background GPS tracking (`navigator.geolocation.watchPosition` is never called)

## 2. Supported Browsers & Operating Systems
| Platform & Browsers | Engine | IndexedDB / Dexie | Service Worker | PWA Install Flow | Background Sync | Web Push & Notifications | Clipboard & Share |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Android** (Chrome, Edge, Brave, Samsung Internet) | Blink | Full | Full | Native `beforeinstallprompt` + Standalone PWA | Supported | Supported (opt-in + VAPID) | Async Clipboard + Web Share |
| **iPhone & iPad** (Safari 16.4+) | WebKit | Full | Full | Manual **Share → Add to Home Screen** (5-step in-app guide) | Fallback (Foreground `visibilitychange` + `online`) | Home Screen Standalone PWA only (opt-in) | Async Clipboard + Web Share |
| **Desktop** (Chrome, Edge, Brave on Windows / macOS / Linux) | Blink | Full | Full | Native install prompt / omnibox icon | Supported | Supported (opt-in + VAPID) | Async Clipboard + Print/PDF |
| **Desktop & Android** (Firefox) | Gecko | Full | Full | Android Install / Desktop Web App | Fallback (Foreground) | Supported (opt-in + VAPID) | Async Clipboard + Print/PDF |
| **macOS** (Safari Sonoma / Sequoia) | WebKit | Full | Full | File → Add to Dock | Fallback (Foreground) | Supported (macOS 13+ opt-in) | Async Clipboard + Web Share |

## 3. Unsupported Feature Fallbacks
Every detected missing capability maps to a deterministic fallback strategy:
1. **`beforeinstallprompt` absent (iOS Safari / Firefox / Brave Shield):** Activates the non-blocking 5-step visual Add to Home Screen guide.
2. **Background Sync (`SyncManager`) absent (Safari / Firefox):** Foreground reconnect (`window.addEventListener('online')`) and tab resume (`visibilitychange`) safely flush queued Dexie sync operations.
3. **Network Information API (`navigator.connection`) absent (Safari / Firefox):** Gracefully falls back to `navigator.onLine`.
4. **Async Clipboard API blocked:** Falls back to selectable plain-text Case Sheet / ISBAR preview and JSON backup download.
5. **IndexedDB blocked (strict private browsing):** Surfaces an explicit storage banner while keeping bundled synthetic samples readable and JSON export enabled.

## 4. Explicit Location Permission Policy
- **Never automatic, never continuous, never background.**
- An optional one-shot coarse locality button (`Check Coarse Locality`) exists inside **Account & Privacy** solely for local timezone/regional verification.
- Exact GPS coordinates are rounded to 1 decimal place (~11 km grid) for local display and **never** transmitted to GA4, GTM, or CaseQuill servers.
