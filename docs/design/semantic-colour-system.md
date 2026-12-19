# CaseQuill Semantic Colour System

## 1. Philosophy & Restrained Clinical Palette
CaseQuill aligns surface contrast, typography, and semantic indicators across **Ward Bright (Light)**, **Study Paper**, and **Night Ward Dark** modes (`apps/app/src/styles/globals.css` and `packages/ui/src/semantic-tokens.ts`).

- **Accessibility First:** Every foreground/background badge and surface token targets **WCAG 2.2 AA (>= 4.5:1 text contrast)** in both light and dark themes.
- **Dual Encoding:** Semantic colours are never used as the sole indicator of meaning; every `StatusBadge` and `NotificationCategoryBadge` pairs distinct colour tokens with a matching Lucide icon and descriptive text label.

## 2. Core Surface & Brand Tokens
| Token Role | Ward Bright (`light`) | Study Paper (`theme-paper`) | Night Ward Dark (`dark`) |
| --- | --- | --- | --- |
| Primary Background (`--cq-bg`) | `#F7F9F8` | `#FCFAF5` | `#0B171D` |
| Surface Card (`--cq-surface`) | `#FFFFFF` | `#FFFDF9` | `#112028` |
| Subtle Surface (`--cq-surface-subtle`) | `#EEF3F4` | `#F4EFE4` | `#182A33` |
| Primary Ink (`--cq-ink`) | `#172B36` | `#172B36` | `#E2ECEF` |
| Muted Ink (`--cq-ink-muted`) | `#526571` | `#526571` | `#A3B4BE` |
| Clinical Teal Accent (`--cq-brand`) | `#0F6B66` | `#0F6B66` | `#72C8C0` |

## 3. Semantic Status & Notification Category Palette
| Semantic State | Light Soft / Ink | Dark Soft / Ink |
| --- | --- | --- |
| Success (`success`) | `#E6F4EA` / `#14532D` | `#103324` / `#86EFAC` |
| Information (`info`) | `#EAF2F9` / `#1E4768` | `#16324A` / `#BFDBFE` |
| Warning / Review (`warning`) | `#FFF4DF` / `#7A4B06` | `#4D2E04` / `#FDE68A` |
| Error / Blocked (`error`) | `#FCEDEA` / `#8C261F` | `#5C1C18` / `#FECACA` |
| Security (`security`) | `#EEF2FF` / `#3730A3` | `#1E2552` / `#C7D2FE` |
| Sync & Offline (`sync`) | `#E6F5F8` / `#0E6073` | `#0E3742` / `#A5F3FC` |
| Reminder (`reminder`) | `#F3EEFE` / `#5B21B6` | `#2A1D4D` / `#DDD6FE` |
| Release & Update (`release`) | `#EAF4FB` / `#0369A1` | `#10334A` / `#BAE6FD` |
| Account (`active`) | `#E6F3F1` / `#084E4A` | `#084E4A` / `#D2F2EE` |
| Pending / Disabled (`pending`) | `#F1F5F9` / `#475569` | `#1E2D36` / `#CBD5E1` |
