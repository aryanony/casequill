# CaseQuill — Real-Device & Assistive Technology Execution Checklist (Stage 8)

**Automated Container Status:** `BLOCKED` — Physical Android/iOS phones, Safari/WebKit, Firefox, Edge, VoiceOver, TalkBack, and NVDA cannot be executed inside this headless Linux Chromium container.  
**Headless Chromium Verification (Desktop 1440×900 + Mobile 390×844 + `axe-core`):** `PASS` (0 console errors, 0 `axe-core` violations, 0 horizontal overflow).

Human QA testers must execute and sign off on every row below against the deployed `https://app-staging.casequill.in` build before any controlled beta or public launch.

---

## 1. Mobile & PWA Device Matrix

| Target Device / Browser | Installable PWA / Home Screen | Offline Reload & Cold Launch | Soft Keyboard & Touch Targets (>=44px) | Voice / Dictation / Focus Order | Print / Export / Share Sheet | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Android Chrome (mid-range device, 4G/offline toggle) | [ ] Install banner & standalone icon | [ ] Airplane mode reload renders local drafts | [ ] Inputs visible above soft keyboard; no zoom jump | [ ] TalkBack reads labels & save states | [ ] JSON backup & print preview work cleanly | `BLOCKED` |
| Android Installed PWA (Standalone) | [ ] Launches without URL bar | [ ] Survives app kill + reopen offline | [ ] Bottom nav respects gesture bar inset | [ ] Conflict banner & Missing Info clear | [ ] Reconnect sync transitions `Syncing` -> `Synced` | `BLOCKED` |
| iPhone Safari (iOS 17/18) | [ ] iOS instructions visible in Account tab | [ ] IndexedDB persists across Safari tab reloads | [ ] No iOS auto-zoom on `<input>` (`>=16px` check) | [ ] VoiceOver rotor headings & landmarks logical | [ ] Print/PDF export & JSON download work | `BLOCKED` |
| iPhone Home-Screen Web App | [ ] Launches standalone with safe-area padding | [ ] Local drafts persist after 24h background | [ ] Sticky action bar avoids home indicator | [ ] VoiceOver announces save state updates | [ ] OAuth / Magic Link returns cleanly to session | `BLOCKED` |

---

## 2. Desktop Browser & Screen Reader Matrix

| Browser / Assistive Tech | Keyboard-Only Navigation (`Tab`/`Esc`/Arrows) | Dark / Paper / Ward Theme Contrast | Print Layout (`Case Sheet` & `Cue Card`) | Multi-Tab Sync / Account Switch Guard | Status |
| --- | --- | --- | --- | --- | --- |
| Desktop Firefox (latest) | [ ] Focus visible on all interactive elements | [ ] All 3 themes readable | [ ] Clean A4 pagination, zero clipped lines | [ ] Unsynced warning triggers before clear | `BLOCKED` |
| Desktop Edge (latest) | [ ] Full keyboard workflow without mouse | [ ] All 3 themes readable | [ ] Clean A4 pagination | [ ] PWA install prompt works | `BLOCKED` |
| Desktop Safari (macOS) | [ ] Full keyboard workflow | [ ] All 3 themes readable | [ ] Clean print preview | [ ] IndexedDB persistence verified | `BLOCKED` |
| NVDA (Windows) / VoiceOver (macOS) | [ ] No unlabeled buttons; switch roles announced | [ ] Clinical status badges announced clearly | [ ] Missing Info warnings read politely | [ ] Modal dialogs trap focus & restore on close | `BLOCKED` |
