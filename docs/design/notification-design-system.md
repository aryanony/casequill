# CaseQuill Notification & Sound Design System

## 1. Architecture & Privacy Boundaries
CaseQuill's notification experience operates across desktop web, tablet, Android PWA, iPhone/iPad Home Screen PWA, the Public Website, Knowledge Hub (`/docs`), and the Admin Control Centre while maintaining strict clinical-safety and privacy guarantees:

- **Zero Clinical Text Guarantee:** Patient names, phone numbers, MRN/UHID/ABHA identifiers, diagnoses, vitals, and internal case reference numbers (`CQ-*`) are automatically rejected or scrubbed by `sanitizeNotificationCopy` (`apps/app/src/lib/notification-center.ts`) and `isPushNotificationCopySafe` (`apps/app/src/lib/notifications.ts`).
- **Default-Off Web Push:** Remote push permissions are never requested on initial visit. Users opt in manually inside Account & Privacy after inspecting browser capabilities and iOS Home Screen (`display-mode: standalone`) prerequisites.
- **No Unsolicited Noises:** Routine typing and background IndexedDB autosave never emit sound or popups. Only meaningful user or connectivity milestones trigger categorized notifications.

## 2. Notification Categories (12 Types)
Defined centrally in `packages/ui/src/semantic-tokens.ts` (`NOTIFICATION_CATEGORY_META`):
1. `success` — Saved backups, recovery confirmations (`check-circle`, `success_confirm`)
2. `information` — Neutral operational notices (`info`, `new_notification`)
3. `reminder` — Generic study review checkpoints (`clock`, `new_notification`)
4. `warning` — Precautionary storage or offline reminders (`alert-triangle`, `important_warning`)
5. `error` — Actionable recovery alerts (`alert-circle`, `error_alert`)
6. `security` — Consent revocation, shared-device wipe, privacy guard notices (`shield-check`, `important_warning`)
7. `account` — Profile & consent preference confirmations (`user-check`, `action_complete`)
8. `payment_subscription` — Pre-launch transparent billing status (`credit-card`, `action_complete`)
9. `sync_offline` — Online/offline transitions & queue recovery (`refresh-cw`, `sync_complete`)
10. `update_release` — Safe non-destructive PWA update readiness (`sparkles`, `new_notification`)
11. `feedback_support` — Local feedback submission confirmations (`message-square`, `action_complete`)
12. `admin_alert` — Governance policy notices (`bell-ring`, `important_warning`)

## 3. In-App Inbox, Priority Grouping & Recovery
Implemented via `NotificationInboxDrawer` & `FloatingToastBanner` (`packages/ui/src/NotificationSystem.tsx`):
- **Priority Separation:** `urgent` and `high` notifications sort above `normal` and `low` items under *Priority Attention*, with unread items prioritized first (`sortAndGroupNotifications`).
- **Deduplication:** `enqueueNotificationPure` suppresses repeated events sharing a `dedupeKey` within the configurable `dedupeWindowMs` (default 4000 ms).
- **Delivery Diagnostics & Retry:** Each item exposes truthful delivery status (`delivered_in_app`, `queued_offline`, `failed_retryable`, `browser_blocked`) with an interactive **Retry** recovery button on retryable failures.
- **Quiet Hours & Do Not Disturb:** `isWithinQuietHours` evaluates both same-day and overnight schedules (e.g. `22:00` → `07:00`). DND and active Quiet Hours mute non-urgent popups and chimes while still recording updates safely inside the Notification Centre inbox.

## 4. Web Audio Sound Library & Truthfulness
Synthesized cleanly in `apps/app/src/lib/sound-engine.ts` with zero external MP3 assets and zero sound loops:
- **6 Harmonic Tones:** `success_confirm`, `important_warning`, `error_alert`, `new_notification`, `sync_complete`, `action_complete`.
- **Controls:** Master Sound Toggle, Master Mute, 0–100% Volume Slider, per-category sound toggles, and 6 interactive Preview buttons.
- **Platform Truthfulness:** Browser Web Audio tones play inside the active CaseQuill tab when allowed by browser autoplay rules and reduced-motion attenuation (`prefers-reduced-motion: reduce`). Lock-screen and OS-level push notification sounds remain governed by the user's operating system and silent switches.
