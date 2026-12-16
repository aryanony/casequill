# CaseQuill PWA Installation & User Support Guide

## 1. Installing on iPhone & iPad (iOS / iPadOS Safari)
Apple iOS does not expose a programmatic JavaScript install prompt. Users install CaseQuill via the 5-step guided flow built into `PwaInstallGuideModal.tsx`:
1. Open CaseQuill in **Safari** (not an in-app browser).
2. Tap the **Share** button (square with upward arrow).
3. Scroll and tap **Add to Home Screen**.
4. Leave **Open as Web App** enabled when prompted.
5. Tap **Add**, then launch CaseQuill from the Home Screen icon.

### Important iOS Support Notes
- **Storage & Session Separation**: A Home Screen web app on iOS has isolated IndexedDB storage and sign-in state separate from a regular Safari tab. Export a JSON backup from Account before switching if you already created drafts in a Safari tab.
- **Offline Sync**: CaseQuill does not rely on Web Background Sync on iOS. Queued changes refresh automatically when returning to the foreground (`visibilitychange`) or regaining connectivity (`online`).
- **Optional Notifications**: On iOS, optional generic reminders require launching from the Home Screen icon first and explicitly enabling permission in Account settings.

## 2. Installing on Android (Chrome / Edge / Brave)
- Tap **Install App** in the top header or Account page when the browser fires `beforeinstallprompt`, or tap the browser menu (`⋮`) → **Install app** / **Add to Home screen**.
- Installed Android PWAs support the 3 quick-launch app icon shortcuts (`New Long Case`, `90-Second Quick Note`, `My Cases`).

## 3. Installing on Desktop (Chrome, Edge, macOS Safari)
- **Chrome / Edge**: Click **Install App** in the top bar or the address-bar install icon.
- **macOS Safari**: Choose **File → Add to Dock…** for a standalone desktop window.

## 4. Storage Eviction & Safe Updates
- Browser storage is not a medical archive or guaranteed permanent backup. Users can inspect quota usage and request persistent storage in **Account → Your Local Storage**, and download free JSON backups anytime.
- App updates appear in a non-blocking banner (`useServiceWorkerUpdate`) and never force-reload during active note capture.
