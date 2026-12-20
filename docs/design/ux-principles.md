# CaseQuill — Human-Centred UX Principles

**Scope:** Public Website, Private Clinical PWA (Desktop, Tablet, Android, iPhone), Visual Knowledge Hub, System/Error States, and Admin Control Centre.  
**Product Guardrails:** Gate 0 Zero-AI enforced; 9 explicit clinical fact states preserved; zero assumed normals; De-Identification mandatory.

---

## 1. Core Usability Promise
Any learner — including a first-year clinical student with minimal software familiarity, tired eyes after a night ward shift, or unstable hospital mobile data — must be able to understand where they are, what to tap next, and whether their notes are safely saved within 3 seconds of opening any screen.

## 2. Ten Non-Negotiable UX Principles
1. **Self-Explanatory First Glance:** Every primary view establishes one clear visual hierarchy: page purpose, primary action, and reassuring status — never walls of competing controls.
2. **Everyday Plain English:** Replace engineering jargon (`IndexedDB`, `Queued Ops`, `Credentials`, `Synchronization`) with plain human words (`Saved on this phone`, `Waiting to sync`, `Connection details`, `Sync your notes`) while preserving exact medical accuracy.
3. **Visual-First Guidance:** Pair unfamiliar concepts with original SVG illustrations, 4-step workflow strips, and contextual `HelpTooltip` popovers rather than expecting users to read manuals.
4. **Honest Clinical Safety Without Friction:** The 9 explicit clinical fact states and De-ID confirmation checks are calm, unmistakable, and fast to tap — never buried or auto-defaulted.
5. **Non-Blocking Onboarding:** First-time orientation (`Quick 1-Min Tour`) is always one click away and never locks users out of immediately exploring a Practice Sample or starting a draft.
6. **Zero Mystery Icons:** Every non-universal action (`Copy`, `Archive`, `Restore`, `Delete`, `Tour`, `Tab guide`) displays a visible text label alongside its icon.
7. **Calm Error Recovery:** Every error or offline state reassures the user first ("Your saved notes on this phone are untouched"), explains what happened in simple English, and offers one clear recovery button.
8. **Respectful, Non-Manipulative Engagement:** Zero dark patterns, fake streaks, guilt notifications, countdown urgency, or decorative pulsing indicators.
9. **Universal Touch & Keyboard Ergonomics:** Primary touch targets maintain `>= 44x44px` hitboxes, mobile form inputs remain `>= 16px` to prevent iOS Safari auto-zoom, and every interactive element exposes a high-contrast `:focus-visible` ring.
10. **Honest Product Boundaries:** Draft templates (`Draft template — clinical review pending`), Synthetic samples (`SYNTHETIC — NOT A REAL PATIENT`), Draft Legal Policies, and `FUTURE` audiences are always transparently labeled.
