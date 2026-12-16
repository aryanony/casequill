---
name: "CaseQuill"
description: "Calm, trustworthy, mobile-first clinical case documentation and learning design system with Ward/Capture and Study/Present modes."
---

## Overview

CaseQuill is a mobile-first clinical case documentation, presentation, and learning workspace for medical students, interns, and supervising clinicians. The visual language balances **clinical credibility** with **academic warmth**: crisp, calm, high-contrast surfaces for fast bedside capture (**Ward / Capture** mode) and warm, paper-inspired reading surfaces for exam preparation and case presentation (**Study / Present** mode).

The design system rejects generic hospital-blue templates, neon AI aesthetics, glassmorphism, and shame-based gamification. Instead, it relies on generous whitespace, unmistakable clinical fact-state controls, and clear typographic hierarchy so students can capture once, identify gaps honestly, and present with confidence.

## Colors

The palette is anchored in **Deep Clinical Teal** (`#0F6B66`) and **Dark Teal** (`#084E4A`), paired with cool clinical neutrals (`#F7F9F8`, `#EEF3F4`) for Ward/Capture mode and a **Warm Paper** surface (`#FCFAF5`) for Study/Present mode.

- **Primary (`#0F6B66`):** Deep clinical teal for primary actions, active navigation, and key focus states.
- **Warm Paper (`#FCFAF5`):** Dedicated reading and case-sheet surface for Study/Present mode and print previews.
- **Semantic Status Tokens:** Calm green (`#23856D`), amber attention (`#A86B16`), error/destructive (`#B64A42`), and information blue (`#356F9D`) are paired with soft container tints. Status is never communicated by color alone—every state includes a text label or icon.

```yaml
colors:
  deep-teal: "#0F6B66"
  dark-teal: "#084E4A"
  teal-tint: "#E6F3F1"
  ink: "#172B36"
  ink-secondary: "#526571"
  warm-paper: "#FCFAF5"
  cool-surface: "#EEF3F4"
  border-subtle: "#DFE7E7"
  calm-green: "#23856D"
  soft-green: "#E7F4EC"
  amber-attention: "#A86B16"
  soft-amber: "#FFF4DF"
  clinical-error: "#B64A42"
  soft-error: "#FCEDEA"
  info-blue: "#356F9D"
  soft-info: "#EAF2F9"
  light:
    primary: "#0F6B66"
    on-primary: "#FFFFFF"
    primary-container: "#E6F3F1"
    on-primary-container: "#084E4A"
    secondary: "#23856D"
    on-secondary: "#FFFFFF"
    secondary-container: "#E7F4EC"
    on-secondary-container: "#0E4B3B"
    tertiary: "#356F9D"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#EAF2F9"
    on-tertiary-container: "#1E4768"
    warning: "#A86B16"
    on-warning: "#0A0A0A"
    warning-container: "#FFF4DF"
    on-warning-container: "#6B4208"
    error: "#B64A42"
    on-error: "#FFFFFF"
    error-container: "#FCEDEA"
    on-error-container: "#7A2822"
    background: "#F7F9F8"
    on-background: "#172B36"
    surface: "#FFFFFF"
    on-surface: "#172B36"
    surface-paper: "#FCFAF5"
    on-surface-paper: "#172B36"
    surface-container-low: "#F7F9F8"
    surface-container: "#EEF3F4"
    surface-container-high: "#E6F3F1"
    on-surface-variant: "#526571"
    outline: "#7A8C96"
    outline-variant: "#DFE7E7"
  dark:
    primary: "#72C8C0"
    on-primary: "#003734"
    primary-container: "#084E4A"
    on-primary-container: "#D2F2EE"
    secondary: "#7DD7BB"
    on-secondary: "#00382B"
    secondary-container: "#0E4B3B"
    on-secondary-container: "#C8F5E6"
    tertiary: "#8CC2ED"
    on-tertiary: "#0D3452"
    tertiary-container: "#1E4768"
    on-tertiary-container: "#D6EBFA"
    warning: "#F0B865"
    on-warning: "#422700"
    warning-container: "#5C3804"
    on-warning-container: "#FFF4DF"
    error: "#F29D96"
    on-error: "#541814"
    error-container: "#7A2822"
    on-error-container: "#FCEDEA"
    background: "#0B171D"
    on-background: "#E2ECEF"
    surface: "#112028"
    on-surface: "#E2ECEF"
    surface-paper: "#16262F"
    on-surface-paper: "#E2ECEF"
    surface-container-low: "#112028"
    surface-container: "#182A33"
    surface-container-high: "#203540"
    on-surface-variant: "#A3B4BE"
    outline: "#667A85"
    outline-variant: "#263B46"
```

## Typography

CaseQuill pairs **Manrope** for calm, authoritative display and section headings with **Inter** for all UI controls, forms, and medical case-sheet body text. **JetBrains Mono** is reserved for non-identifying case reference codes (e.g., `CQ-7492-M`) and tabular numeric alignment.

- **Clinical & Numeric Clarity:** All vitals, timestamps, timers, and lab values use `tabular-nums` (`font-variant-numeric: tabular-nums`).
- **Presentation Readability:** Case presentation text scales up to `18px–26px` in Study/Present mode and remains legible when printed without shrinking to fit a single page.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  presentation-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.2px
```

## Layout & Spacing

CaseQuill is **mobile-first** (`390 × 844 px` primary viewport, tested down to `360 px`) and adapts cleanly to tablet (`768–1024 px`) and desktop (`1280–1440 px`).

- **One-Handed Mobile Ergonomics:** Primary actions ("New case", "Save & next", "Continue draft") sit within thumb reach. Major destinations use a 4-item bottom navigation bar (`Today`, `Cases`, `Learn`, `Account`), while focused task flows (case capture, presentation mode) hide bottom navigation and use a sticky bottom action bar.
- **Touch Targets:** All interactive controls, chips, and fact-state buttons maintain at least `44 × 44 px` hit area.
- **4px / 8px Spacing Rhythm:** Consistent `16px` mobile page gutters, `12px–16px` card padding, and `24px–32px` section spacing.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin-mobile: 16px
  page-margin-desktop: 32px
  touch-min: 44px
```

## Elevation & Depth

Hierarchy is established through **tonal surface contrast** and **crisp 1px borders** (`#DFE7E7`), not heavy drop shadows or translucent blurs.

- **Ward / Capture Mode:** Background `#F7F9F8` with `#FFFFFF` cards and `1px` `#DFE7E7` borders for fast scanning under bright ward lighting.
- **Study / Present Mode:** Warm paper `#FCFAF5` case-sheet surfaces with generous vertical rhythm and subtle `1px` dividers.
- **Restrained Shadows:** Only floating action buttons, bottom sheets, and sticky bottom bars use a soft, low-opacity shadow (`0 4px 16px rgba(23, 43, 54, 0.08)`). Glassmorphism and `backdrop-blur` are avoided.

## Shapes

Medium, approachable rounded corners communicate modern healthcare software without feeling toy-like. Inner radii step down cleanly inside padded containers.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is purposeful, fast, and calm (`100ms–250ms`). It confirms local saves, sync state changes, and bottom-sheet transitions without delaying clinical data entry. All animations respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, plain-spoken, supportive, and medically credible. Never robotic, urgent without cause, or shame-oriented.
- **Capitalisation:** Sentence case across all headings, buttons, navigation items, and badges (except established acronyms like `ISBAR`, `MBBS`, `SpO2`, `BP`).
- **Clinical Fact-State Vocabulary:** Every clinical field uses explicit, unambiguous states: `Present`, `Negative`, `Not entered`, `Not asked`, `Not examined`, `Not available`, `Not applicable`, `Needs review`.
- **Save & Sync Transparency:** Never display ambiguous "Saved". Always specify `Saved on this phone`, `Syncing`, `Synced`, `Sync needs attention`, or `Conflict saved as a copy`.
- **De-identification:** Remind users clearly not to enter patient names, phone numbers, addresses, hospital numbers, or ABHA IDs.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** always pair status colors with a text label or icon (never color alone).
- **Do** keep all clinical inputs blank/unselected (`Not entered`) by default.
- **Do** label synthetic educational cases clearly as `SYNTHETIC — NOT A REAL PATIENT`.
- **Do** label any future AI draft as `AI draft — review required` with source-field traceability.
- **Don't** preselect "Normal" or convert blank fields into negative findings.
- **Don't** style a numeric vital or lab value in red simply because it is high; only apply abnormal styling when explicitly marked abnormal or when a validation error occurs.
- **Don't** use emojis as UI icons, decorative gradients on cards, or shame-based streaks.
- **Don't** allow sticky footers to cover form inputs or shrink touch targets below `44 × 44 px`.
