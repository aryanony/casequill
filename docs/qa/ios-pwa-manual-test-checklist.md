# CaseQuill iPhone & iPad (iOS Safari) PWA Manual Test Checklist

**Status:** **BLOCKED** — Must be executed on a physical iPhone (iOS 16.4+ / iOS 17+ / iOS 18+) against a live HTTPS staging deployment before any public launch.

## Pre-Test Setup
- Device: Physical iPhone with Safari (plus iPad if available).
- Origin: Live HTTPS Staging URL (`https://app-staging.casequill.in`).
- Data rule: Use synthetic practice data ONLY.

## Checklist
1. **First Visit Experience**:
   - [ ] Open staging URL in Safari. Verify **no blocking install popup** appears on visit #1.
   - [ ] Verify top notch / Dynamic Island and bottom Home Indicator respect `viewport-fit=cover` and safe areas without clipping.
   - [ ] Tap an input field inside a new case; verify Safari does **not** auto-zoom (`16px` mobile input font size).
2. **Second Visit Subtle Hint & 5-Step Guide**:
   - [ ] Reload or revisit on visit #2; verify the subtle non-blocking iPhone install hint appears at the top and can be dismissed permanently.
   - [ ] Tap **See 5 steps** (or **Install** in header / Account); verify `PwaInstallGuideModal` renders the 5-step Safari guide and storage isolation notice clearly.
3. **Add to Home Screen Installation**:
   - [ ] Tap Safari Share → **Add to Home Screen** → keep **Open as Web App** on → tap **Add**.
   - [ ] Verify the CaseQuill icon renders cleanly on the iPhone Home Screen (`apple-touch-icon.png`).
   - [ ] Launch from the Home Screen icon; verify standalone mode (`navigator.standalone === true`, no Safari address bar chrome).
4. **Offline Bedside Capture & Persistence**:
   - [ ] Create a synthetic Medicine Long Case, enter explicit fact states (e.g., Present, Negative, Not examined), and enable Airplane Mode.
   - [ ] Force-close and relaunch the Home Screen PWA while in Airplane Mode; verify app shell loads and entered facts persist in IndexedDB.
   - [ ] Disable Airplane Mode and foreground the app; verify `visibilitychange` / `online` triggers fire cleanly without relying on Background Sync.
5. **Storage Isolation & Optional Notifications**:
   - [ ] Confirm drafts created in a regular Safari tab are separate from the Home Screen PWA storage (matching the UI notice).
   - [ ] In **Account**, inspect Storage Telemetry and verify Notifications stay disabled by default and never display clinical content.
