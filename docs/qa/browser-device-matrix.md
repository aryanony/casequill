# Browser, Viewport & Device Matrix (`docs/qa/browser-device-matrix.md`)

| Environment / Viewport | Engine / Device | Execution Status | Key Findings |
|---|---|---|---|
| Desktop `1440 × 900` | Headless Chromium (`playwright-cli`) | `PASS` | `0px` horizontal overflow; split-view live preview active |
| Desktop `1280 × 800` | Headless Chromium (`playwright-cli`) | `PASS` | `0px` overflow; `0` `axe-core` WCAG 2.2 AA violations (Light & Dark); 0 console/page errors |
| Tablet Landscape `1024 × 768` | Headless Chromium (`playwright-cli`) | `PASS` | `0px` overflow; sidebar + split-view active |
| Tablet Portrait `768 × 1024` | Headless Chromium (`playwright-cli`) | `PASS` | `0px` overflow |
| Mobile `390 × 844` | Headless Chromium (`playwright-cli`) | `PASS` | `0px` overflow; mobile bottom nav visible; full-page screenshot inspected |
| Compact Mobile `360 × 800` | Headless Chromium (`playwright-cli`) | `PASS` | `0px` overflow; mobile bottom nav visible |
| A4 Print `794 × 1123` (`@media print`) | Headless Chromium (`playwright-cli`) | `PASS` | Header/nav hidden, `0px` overflow, disclaimer & clinical sections crisp |
| Safari / WebKit (iOS 17/18 + macOS) | Physical iPhone / macOS | `BLOCKED` | Not installed in Linux container — required before launch |
| Firefox (Desktop / Android) | Gecko | `BLOCKED` | Not installed in Linux container — required before launch |
| Physical Low-End Android (4GB RAM, Chrome) | Android PWA Install & Ward Brightness | `BLOCKED` | Physical hardware unavailable — required before pilot launch |
