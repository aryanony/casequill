# CaseQuill Android Chrome PWA Manual Test Checklist

**Status:** **BLOCKED** — Must be executed on a physical Android device (Chrome 120+) against a live HTTPS staging deployment before any public launch.

## Pre-Test Setup
- Device: Physical Android phone (360px–430px width) running Google Chrome.
- Origin: Live HTTPS Staging URL (`https://app-staging.casequill.in`).
- Data rule: Use synthetic practice data ONLY.

## Checklist
1. **Native Install Prompt (`beforeinstallprompt`)**:
   - [ ] Open staging URL in Chrome; verify the **Install** trigger activates once Chrome deems the app installable.
   - [ ] Complete installation and verify adaptive/maskable launcher icon renders without clipping (`pwa-maskable-512x512.png`).
2. **App Icon Shortcuts**:
   - [ ] Long-press the installed CaseQuill app icon; verify 3 shortcuts appear (`New Long Case`, `90-Second Quick Note`, `My Cases`).
   - [ ] Tap `New Long Case` (`/?action=new-long`) and confirm it opens directly into a freshly created local Medicine Long Case.
3. **Offline Capture, Navigation & Rotation**:
   - [ ] Enable Airplane Mode, relaunch installed PWA, capture facts across all 9 explicit fact states, and verify zero network-failure crashes.
   - [ ] Rotate device between portrait and landscape (`orientation: "any"`) and confirm zero horizontal overflow and usable touch targets (`>= 44px`).
4. **Safe Service Worker Update Flow**:
   - [ ] Deploy a new staging build while a case is open; confirm the app does **not** force-reload mid-edit and shows the non-blocking update banner (`useServiceWorkerUpdate`).
   - [ ] Exit capture and tap **Update now**; confirm clean reload with all local IndexedDB drafts intact.
5. **Storage Persistence & Export**:
   - [ ] In **Account**, test **Request persistent storage** and **Export local data (JSON)**; confirm valid JSON download.
