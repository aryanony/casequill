# CaseQuill — Visual Language & Semantic Token System

## 1. Palette & Three-Mode Surface Architecture
CaseQuill supports three deliberate clinical reading themes via `/apps/app/src/styles/globals.css`:

| Theme | Background (`--cq-bg`) | Primary Surface (`--cq-surface`) | Primary Ink (`--cq-ink`) | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Ward Bright (Light)** | `#F7F9F8` | `#FFFFFF` | `#172B36` | High-glare wards & bright daylight |
| **Study Paper** | `#FCFAF5` | `#FFFDF9` | `#172B36` | Long case revision & viva rehearsal |
| **Night Ward Dark** | `#0B171D` | `#112028` | `#E2ECEF` | Night duties & low-light rounds |

Tailwind v4 dark mode is explicitly bound to `.dark` (`@custom-variant dark (&:where(.dark, .dark *));`) so light/dark theme toggles remain 100% consistent regardless of OS color scheme.

## 2. Semantic Status Colors (Always Paired with Icon + Text)
Every semantic state uses dedicated CSS custom properties with WCAG AA (`>= 4.5:1`) contrast in both Light and Dark modes:

| Semantic State | Light Ink / Soft Fill | Dark Ink / Soft Fill | Meaning |
| :--- | :--- | :--- | :--- |
| **Brand / Active** | `#0F6B66` / `#E6F3F1` | `#72C8C0` / `#084E4A` | Primary CTA, active navigation, healthy state |
| **Success** | `#166534` / `#E6F4EA` | `#86EFAC` / `#103324` | Saved locally, confirmed action |
| **Info** | `#1E4768` / `#EAF2F9` | `#BFDBFE` / `#16324A` | Privacy notice, neutral guidance |
| **Warning / Review** | `#7A4B06` / `#FFF4DF` | `#FDE68A` / `#4D2E04` | Draft template notice, synthetic label, attention needed |
| **Error / Conflict** | `#8C261F` / `#FCEDEA` | `#FECACA` / `#5C1C18` | Identifier detected, blocked RBAC, sync version conflict |
| **Pending / Disabled** | `#475569` / `#F1F5F9` | `#CBD5E1` / `#1E2D36` | Waiting to sync, locked Gate 0 / future feature |

## 3. Typography Hierarchy
- **Display & Headings (`--cq-font-display`):** `Manrope` with `text-wrap: balance;` on `h1`–`h4` for clean editorial line wrapping.
- **Body & Forms (`--cq-font-body`):** `Inter` with generous `1.5–1.6` line-height and `>= 16px` mobile input sizing.
- **Clinical Refs, Vitals & Counters (`--cq-font-mono`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums;` for aligned vitals, case refs (`CQ-SYN1-M`), and counts.

## 4. Original SVG Illustration System (`@casequill/ui`)
12 lightweight, responsive, theme-aware inline SVG illustrations (`CaseQuillIllustration`) reinforce comprehension without external asset bloat or latency:
`getting-started`, `create-case`, `writing-notes`, `saved-on-phone`, `offline-mode`, `sync-notes`, `learning`, `privacy-shield`, `install-app`, `feedback`, `error-recovery`, `empty-cases`.

## 5. Anti-Slop Visual Hygiene
- Zero decorative pulsing status dots or glowing gradients.
- Zero stacked metadata pill badges on cards (static metadata uses clean unboxed text separated by `·`).
- Single-elevation cards (`1px` subtle borders, soft `rounded-2xl` / `rounded-3xl` geometry) with zero nested card-in-card clutter.
