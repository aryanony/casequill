# CaseQuill — Shared Component Guidelines (`@casequill/ui`)

All product surfaces (`apps/app`, `apps/site`, `apps/admin`) share accessible primitives exported from `packages/ui/src/index.ts`.

## 1. Core Shared Components

| Component | Purpose | Accessibility & Ergonomic Contract |
| :--- | :--- | :--- |
| **`Button`** | Standardized actions (`primary`, `secondary`, `subtle`, `ghost`, `danger`) | `min-h-[44px]` on `md`/`lg`, `whitespace-nowrap`, visible focus ring, disabled state, optional `loading` spinner |
| **`StatusBadge`** | Semantic state indicator (`success`, `info`, `warning`, `error`, `pending`, `sync`, `review`, `conflict`, `disabled`, `active`) | Always renders an icon + plain-language text (never color-only) |
| **`HelpTooltip`** | Contextual tap/click plain-English explanation popover | `aria-expanded`, `aria-controls`, `role="dialog"`, Escape & outside-click dismissal |
| **`EmptyState`** | Friendly illustrated empty screen with clear next-step CTAs | Pairs `CaseQuillIllustration` + reassuring headline + 1-line explanation + Primary/Secondary `Button` |
| **`WorkflowStrip`** | 4-step visual workflow orientation bar | Responsive 1→2→4 column grid with `tabular-nums` step indices |
| **`SkeletonBlock`** | Calm loading placeholder matching content layout | `role="status"` + `aria-label`, automatically stops pulsing under `prefers-reduced-motion` |
| **`InlineNotice`** | Reassuring info/success/warning/error callout | Semantic border + high-contrast text in both Light & Dark modes |
| **`CaseQuillIllustration`** | Theme-aware original SVG clinical visuals | `aria-hidden="true"` when decorative; `role="img"` + descriptive `aria-label` when informative |
| **`SaveStateIndicator`** | Exact PRD bedside save-state readout | Preserves approved clinical save-state copy (`Saved locally`, `Syncing`, `Synced`, `Offline`, etc.) |
| **`FactStateSelector`** | 9 explicit clinical fact state picker | Zero preselected normals; clear active contrast & keyboard support |
| **`DeIdConfirmModal`** | Mandatory pre-copy/export privacy confirmation | Scans text for phones, emails, Aadhaar, UHIDs before enabling copy |

## 2. Usage Rules
- Never render icon-only buttons for non-obvious actions (`Copy`, `Archive`, `Delete`, `Tour`); pair every icon with a short visible label.
- Never show bare `"No data"` or empty white boxes — always render `EmptyState` with a helpful action.
- Keep desktop top bars to a single crisp line with concise links and `whitespace-nowrap shrink-0`.
