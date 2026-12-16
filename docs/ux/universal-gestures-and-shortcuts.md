# CaseQuill — Universal Smart Gestures, Keyboard Shortcuts & Interaction System

**Scope:** Public Website, Private Clinical PWA, Admin Control Centre, Knowledge Hub (`/docs`), Desktop (Windows / macOS / Linux), Tablets (iPadOS / Android), iPhone (iOS Safari & PWA), Android (Chrome / Edge / Brave PWA), Touchscreens, Trackpads, and External Keyboards.

---

## 1. Platform-Specific Research & Grounding

CaseQuill's interaction architecture aligns selectively with official platform interaction guidelines while rejecting gestures that risk accidental clinical data loss or conflict with OS/browser chrome:

### Apple Human Interface Guidelines (iOS, iPadOS, macOS)
- **Modifier Convention:** Primary command modifier is `⌘` (Command), paired with `⌥` (Option) and `⇧` (Shift). CaseQuill detects macOS, iOS, and desktop-class iPadOS (`MacIntel` with `maxTouchPoints > 1`) automatically and formats every shortcut hint with `⌘` / `⌥` / `↵`.
- **System Edge Protection:** iOS Safari and standalone PWAs reserve the left screen edge for back navigation and the bottom `24px` zone for the Home Indicator. CaseQuill enforces `OS_HORIZONTAL_EDGE_GUARD_PX = 28px` and `IOS_BOTTOM_HOME_GUARD_PX = 24px` so in-app horizontal swipes never intercept iOS system gestures.
- **Sheets & Touch Targets:** Mobile dialogs and help panels open as bottom sheets with a top grab handle and swipe-down-to-dismiss (`>= 84px`), paired with an always-visible Close button and `Esc` support for external iPad/Mac keyboards.
- **Pinch-to-Zoom:** `index.html` keeps `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />` without `user-scalable=no` or `maximum-scale=1`, preserving native Safari/Chrome pinch-to-zoom for clinical reading comfort.

### Google Android Material Design & System Gesture Navigation
- **Edge Back & Predictive Back:** Android 10–15 gesture navigation uses both left and right screen edges for system Back. CaseQuill guards both left (`<= 28px`) and right (`>= viewportWidth - 28px`) edges and pushes clean browser History entries when opening a Case Workspace so hardware/gesture Back returns gracefully to the Cases list instead of closing the PWA.
- **List Actions & Pull-to-Refresh:** On `CasesListView`, pulling down at `scrollTop <= 2` (`>= 72px` vertical dominance) refreshes local IndexedDB drafts alongside a visible Refresh button. Swiping left on a case card reveals strictly **non-destructive** quick actions (`Copy`, `Archive`, or `Restore` — never silent delete).
- **Haptics:** Optional subtle vibration via `navigator.vibrate()` on Android Chrome/Edge when enabled in Preferences and when `prefers-reduced-motion` is off.

### Microsoft Windows, Linux & Fluent Accessibility Conventions
- **Modifier Convention:** Primary modifier is `Ctrl` paired with `Alt` and `Shift`, rendered with clear `+` separators (`Ctrl + K`, `Ctrl + S`, `Alt + 1`).
- **Keyboard-First Navigation:** Predictable `Tab` / `Shift + Tab` order, `ArrowUp` / `ArrowDown` + `Enter` inside the Command Palette and Context Menu, `Esc` to dismiss any overlay and restore focus, and `Ctrl + Z` safe Undo for reversible archive/entry actions (never hijacking native text undo inside inputs).
- **Browser Shortcut Coexistence:** Because Chrome/Edge/Firefox on Windows and macOS sometimes reserve `Ctrl/⌘ + N` to open a new browser window, CaseQuill supports both `Ctrl/⌘ + N` (`preventDefault` when permitted) **and** a guaranteed browser-safe fallback (`Alt + N`) plus the Command Palette (`Ctrl/⌘ + K`).

---

## 2. Complete Platform Support & Fallback Matrix

| Interaction | Windows / Linux | macOS | iPadOS (Touch + Keyboard) | iPhone (iOS PWA) | Android (PWA) | Accessible Button Fallback |
| --- | --- | --- | --- | --- | --- | --- |
| Command Palette & Quick Search | `Ctrl + K` | `⌘ K` | `⌘ K` / Header button | Header Search icon | Header Search icon | Top bar search & Command button |
| Verify Safe Local Save | `Ctrl + S` | `⌘ S` | `⌘ S` | Auto-saved locally | Auto-saved locally | Auto-save + Command Palette |
| New Medicine Long Case | `Ctrl + N` or `Alt + N` | `⌘ N` or `⌥ N` | `⌘ N` or `⌥ N` | Tap `New Long Case` | Tap `New Long Case` | Primary `New Case` CTA |
| Contextual Primary Action | `Ctrl + Enter` | `⌘ ↵` | `⌘ ↵` | Tap `Next Section` / `Case Sheet` | Tap `Next Section` / `Case Sheet` | Primary section advance button |
| Safe Undo (Archive / Fact) | `Ctrl + Z` (outside inputs) | `⌘ Z` (outside inputs) | `⌘ Z` + Toast Undo | Toast `Undo` button | Toast `Undo` button | Inline `Undo` button on toast |
| Shortcuts & Gestures Help | `?` (outside inputs) | `?` (outside inputs) | `?` / Header icon | Header Keyboard icon | Header Keyboard icon | Top bar `Shortcuts` / Settings |
| Close Modal / Sheet / Menu | `Esc` | `Esc` | `Esc` / Swipe down | Swipe down / `Close` | Swipe down / OS Back | Visible `Close` button |
| Switch Top-Level Tabs | `Alt + 1..4` | `⌥ 1..4` | `⌥ 1..4` / Rail tap | Bottom tab bar | Bottom tab bar | Sidebar / Bottom tab bar |
| Viva Slide Navigation | `←` / `→` | `←` / `→` | `←` / `→` or Swipe | Swipe left / right | Swipe left / right | `Previous` / `Next` buttons |
| Viva Timer Start / Pause | `Space` (outside inputs) | `Space` (outside inputs) | `Space` or Double-tap | Double-tap timer | Double-tap timer | `Start` / `Pause` button |
| Case Card Quick Actions | Right-click card | Right-click / Ctrl-click | Long-press (520ms) / Swipe | Swipe left / Long-press | Swipe left / Long-press | Inline `Copy`, `Archive`, `Delete` |
| Pull-to-Refresh Case List | Visible `Refresh` button | Visible `Refresh` button | Pull down / `Refresh` | Pull down / `Refresh` | Pull down / `Refresh` | Visible `Refresh` button |
| Reorder Chief Complaints | Drag handle or Up/Down | Drag handle or Up/Down | Drag handle or Up/Down | Up / Down buttons | Drag or Up / Down | `Move Up` / `Move Down` buttons |
| Haptic Feedback | Gracefully ignored | Gracefully ignored | iOS WebKit silent fallback | iOS WebKit silent fallback | Optional `navigator.vibrate` | Visual status confirmation |

---

## 3. Reserved Browser & OS Shortcuts (Never Overridden)

CaseQuill enforces an explicit `RESERVED_BROWSER_COMBOS` allowlist protection in `apps/app/src/lib/interaction-manager.ts`. Neither the app nor user custom bindings may override:

- **Tab & Window Management:** `Mod+W`, `Mod+Shift+W`, `Mod+T`, `Mod+Shift+T`, `Mod+Q`, `Mod+H`, `Mod+M`
- **Navigation & Reload:** `Mod+R`, `Mod+Shift+R`, `Mod+L`, `Alt+ArrowLeft`, `Alt+ArrowRight`, `F5`, `F11`, `F12`
- **Native Text Editing & Print:** `Mod+C`, `Mod+V`, `Mod+X`, `Mod+A`, `Mod+P` (and `Mod+Z` inside any `input`, `textarea`, `select`, or `contenteditable`)
- **Browser Zoom:** `Mod+0`, `Mod+=`, `Mod++`, `Mod+-`

---

## 4. Clinical Safety & Accessibility Rules

1. **Zero Silent Destructive Actions:** No gesture, swipe, or keyboard shortcut can permanently delete, overwrite, submit, or share clinical notes. Swiping a case card only reveals `Copy` / `Archive` / `Restore`; archiving displays an immediate reversible `Undo` button and supports `Ctrl/⌘ + Z`. Permanent deletion always requires an explicit button click and confirmation dialog.
2. **Strict Text-Input Isolation:** `isEditableEventTarget()` blocks single-key shortcuts (`?`, `Space`, `ArrowLeft/Right`) and app-level `Mod+Z` while focus is inside any text field, textarea, select, or contenteditable element.
3. **Scroll vs. Swipe Angle Discrimination:** Horizontal swipes require `|dx| >= 56px`, duration `<= 900ms`, and `|dx| > |dy| * 1.6`, preventing accidental tab switches while scrolling long clinical history forms.
4. **Visual Discovery & User Control:**
   - First-use `InteractionHintBanner` prompts are quiet, dismissible, and persisted in `localStorage` (`casequill_interaction_prefs_v1`) so dismissed hints never return unless the user clicks **Restore Hints**.
   - Users can inspect platform-specific instructions (`macOS`, `Windows/Linux`, `iPhone/iPad`, `Android`), customize safe shortcuts with real-time conflict & browser-reserve validation, test touch/pointer gestures inside the **Interactive Gesture Practice Pad**, or disable hints/haptics anytime under **Account & Preferences → Smart Gestures & Keyboard Shortcuts**.
5. **Reduced Motion & WCAG 2.2 AA:** All modals/bottom sheets manage focus and restore focus on close, expose semantic ARIA roles (`dialog`, `menu`, `menuitem`, `region`), maintain `>= 36–44px` interactive targets, and disable haptics and motion animations under `prefers-reduced-motion: reduce`.
