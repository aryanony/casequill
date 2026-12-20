# CaseQuill Iconography Guidelines

## 1. Unified Icon Library
All interfaces (Clinical App, Public Website, Knowledge Hub, Admin Control Centre, Notification Centre) standardize exclusively on **Lucide React** stroke icons (`2px` uniform stroke geometry) paired cleanly with semantic containers (`w-8 h-8 rounded-xl` for cards/toasts, `w-3 h-3`–`w-3.5 h-3.5` for inline status pills).

## 2. Canonical Category-to-Icon Mapping (`NotificationIcon`)
| Category | Icon Key | Meaning |
| --- | --- | --- |
| Success | `check-circle` | Completed export, save, or verified action |
| Information | `info` | Neutral product/context update |
| Reminder | `clock` | Timed viva study or review checkpoint |
| Warning | `alert-triangle` | Non-blocking caution or offline queue notice |
| Error | `alert-circle` | Failed or blocked action needing retry |
| Security | `shield-check` | Privacy boundary, consent, or local data wipe |
| Account | `user-check` | Account preferences or consent saved |
| Payment & Subscription | `credit-card` | Plan & transparent gate status |
| Sync & Offline | `refresh-cw` | Online recovery or local queue transition |
| Update & Release | `sparkles` | Non-destructive PWA shell update |
| Feedback & Support | `message-square` | Template/accessibility feedback recorded |
| Admin & System Alert | `bell-ring` | Governance or system-wide alert |

## 3. Accessibility & Motion Rules
- **Decorative Icons:** Every icon paired with visible text uses `aria-hidden="true"` so screen readers announce concise semantic labels cleanly without duplication.
- **Icon-Only Buttons:** Controls such as Notification Bell (`desktop-notifications-btn`, `mobile-notifications-btn`), Dismiss (`inbox-dismiss-*`), and Drawer Close carry explicit descriptive `aria-label` values (including live unread counts).
- **No Decorative Pulsing:** Unread notifications rely on crisp tabular numeric counters and high-contrast surface elevation rather than distracting pulsing dots.
