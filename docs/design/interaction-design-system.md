# CaseQuill Interaction Design System (Stage 15)

## 1. Core Principles
- **Clarity in Clinical Context:** Every interactive surface communicates state clearly in bright ward lighting (Light & Ward Paper) and night-duty environments (Dark).
- **Zero Native Clutter:** Replaced raw `<select>` elements across the Public Website, Knowledge Hub, Clinical App, and Admin Control Centre with collision-aware `SelectDropdown` controls.
- **Physical & Spatial Integrity:** Dropdowns, popovers, and tooltips (`HelpTooltip`) compute fixed viewport coordinates so menus never clip at `320px–390px` mobile edges or `768px` bottom edges.

## 2. Standardized Control Suite (`packages/ui/src/FormControls.tsx`)
| Component | Key Capabilities | Accessibility & Touch |
| :--- | :--- | :--- |
| `SelectDropdown<T>` | Auto up/down placement via `computeDropdownPlacement()`, horizontal clamping (`12px` margin), optional inline search filter, `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`/`Esc` support | `role="listbox"`, `aria-expanded`, `aria-selected`, `min-h-[40–44px]`, clear active highlight |
| `MultiSelectDropdown<T>` | Collision-aware multi-option picker with search filter, count summary, Clear & Done footer | `role="listbox"`, `aria-multiselectable="true"`, `min-h-[40px]` rows |
| `ToggleSwitch` | Tactile thumb transition, semantic visual track, adaptive haptic dispatch on change | `role="switch"`, `aria-checked`, `44x24px` pill inside `>= 44px` hit row |
| `RangeSlider` | Gradient track progress fill, crisp thumb shadow ring, optional milestone quick-select ticks, `-`/`+` increment buttons | `aria-valuemin`/`max`/`now`, keyboard stepping, tabular numeric readout |
| `RadioGroup<T>` | Card-style multi-option selection with active border glow and indicator dot | `role="radiogroup"` / `role="radio"`, arrow-friendly layout |
| `ProgressStepper` | Multi-step completion bar with completed, active, and pending states | Tabular numeric step counter and accessible labels |
| `HelpTooltip` | Viewport-clamped fixed popover avoiding side/bottom clipping on mobile | `aria-expanded`, `Escape` dismiss, outside-click dismiss |

## 3. Cursor & Affordance Contract (`apps/app/src/styles/globals.css`)
- **Interactive Controls (`button`, `a[href]`, `[role="button"]`, `[role="switch"]`, `[role="option"]`, `[role="tab"]`, `select`, `label:has(input)`):** `cursor: pointer;`
- **Draggable Reorder Handles (`[draggable="true"]`):** `cursor: grab;`, `:active { cursor: grabbing; }`
- **Editable Inputs (`input`, `textarea`):** `cursor: text;`
- **Disabled States (`[disabled]`, `[aria-disabled="true"]`):** `cursor: not-allowed; opacity: 0.65;`

## 4. Layering & Z-Index Scale
1. Base Page Flow: `z-0` – `z-10`
2. Sticky Navigation / Floating Mobile Capture Bar: `z-30` – `z-40`
3. Modals, Drawers, Confirm Gates (`DeIdConfirmModal`, Command Palette): `z-50` – `z-60`
4. Collision-Aware Menus & Popovers (`SelectDropdown`, `HelpTooltip`): `z-[80]`
5. Splash / Initialization / Connectivity Recovery Indicators: `z-[90]` (non-blocking dismiss button always clickable)
