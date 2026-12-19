/**
 * CaseQuill Coordinated Semantic Colour, Icon & Badge System (Stage 16).
 *
 * Restraint & Accessibility Policy:
 * - Preserves Deep Clinical Teal (#0F6B66 / #72C8C0) primary identity and Ward / Paper / Dark themes.
 * - Uses single cohesive Lucide icon system across every surface.
 * - Guarantees WCAG 2.2 AA contrast (>= 4.5:1 text) across Light, Study Paper, and Night Ward Dark.
 * - Zero hue-only signaling: every status/category maps to an explicit icon + accessible label + surface.
 */

export type NotificationCategory =
  | 'success'
  | 'information'
  | 'reminder'
  | 'warning'
  | 'error'
  | 'security'
  | 'account'
  | 'payment_subscription'
  | 'sync_offline'
  | 'update_release'
  | 'feedback_support'
  | 'admin_alert';

export type NotificationPriority = 'urgent' | 'high' | 'normal' | 'low';

export type NotificationIconKey =
  | 'check-circle'
  | 'info'
  | 'clock'
  | 'alert-triangle'
  | 'alert-circle'
  | 'shield-check'
  | 'user-check'
  | 'credit-card'
  | 'refresh-cw'
  | 'sparkles'
  | 'message-square'
  | 'bell-ring';

export type SoundCueKey =
  | 'success_confirm'
  | 'important_warning'
  | 'error_alert'
  | 'new_notification'
  | 'sync_complete'
  | 'action_complete';

export interface SemanticCategoryMeta {
  category: NotificationCategory;
  label: string;
  shortLabel: string;
  iconKey: NotificationIconKey;
  defaultPriority: NotificationPriority;
  defaultSound: SoundCueKey;
  /** Accessible light + dark styling for badges/pills */
  badgeClasses: string;
  /** Subtle surface tint for toast / inbox card */
  surfaceClasses: string;
  /** Icon container surface */
  iconBoxClasses: string;
  /** Subtle edge accent border */
  borderClasses: string;
}

export const NOTIFICATION_CATEGORY_META: Record<NotificationCategory, SemanticCategoryMeta> = {
  success: {
    category: 'success',
    label: 'Success',
    shortLabel: 'Success',
    iconKey: 'check-circle',
    defaultPriority: 'normal',
    defaultSound: 'success_confirm',
    badgeClasses:
      'bg-[#E6F4EA] dark:bg-[#103324] text-[#14532D] dark:text-[#86EFAC] border-[#166534]/25 dark:border-[#22C55E]/30',
    surfaceClasses:
      'bg-[#F3FAF5] dark:bg-[#0E241A] border-[#166534]/20 dark:border-[#22C55E]/25',
    iconBoxClasses:
      'bg-[#DCFCE7] dark:bg-[#14432D] text-[#15803D] dark:text-[#86EFAC]',
    borderClasses: 'border-[#166534]/25 dark:border-[#22C55E]/30',
  },
  information: {
    category: 'information',
    label: 'Information',
    shortLabel: 'Info',
    iconKey: 'info',
    defaultPriority: 'low',
    defaultSound: 'new_notification',
    badgeClasses:
      'bg-[#EAF2F9] dark:bg-[#16324A] text-[#1E4768] dark:text-[#BFDBFE] border-[#356F9D]/25 dark:border-[#60A5FA]/30',
    surfaceClasses:
      'bg-[#F4F8FC] dark:bg-[#102334] border-[#356F9D]/20 dark:border-[#60A5FA]/25',
    iconBoxClasses:
      'bg-[#DBEAFE] dark:bg-[#1E3A5F] text-[#1D4ED8] dark:text-[#93C5FD]',
    borderClasses: 'border-[#356F9D]/25 dark:border-[#60A5FA]/30',
  },
  reminder: {
    category: 'reminder',
    label: 'Reminder',
    shortLabel: 'Reminder',
    iconKey: 'clock',
    defaultPriority: 'normal',
    defaultSound: 'new_notification',
    badgeClasses:
      'bg-[#F3EEFE] dark:bg-[#2A1D4D] text-[#5B21B6] dark:text-[#DDD6FE] border-[#6D28D9]/25 dark:border-[#A78BFA]/30',
    surfaceClasses:
      'bg-[#F9F6FE] dark:bg-[#1D1536] border-[#6D28D9]/20 dark:border-[#A78BFA]/25',
    iconBoxClasses:
      'bg-[#EDE9FE] dark:bg-[#3B2870] text-[#6D28D9] dark:text-[#C4B5FD]',
    borderClasses: 'border-[#6D28D9]/25 dark:border-[#A78BFA]/30',
  },
  warning: {
    category: 'warning',
    label: 'Warning',
    shortLabel: 'Warning',
    iconKey: 'alert-triangle',
    defaultPriority: 'high',
    defaultSound: 'important_warning',
    badgeClasses:
      'bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border-[#C98A2B]/35 dark:border-[#F59E0B]/35',
    surfaceClasses:
      'bg-[#FFF9ED] dark:bg-[#2F1D06] border-[#C98A2B]/30 dark:border-[#F59E0B]/30',
    iconBoxClasses:
      'bg-[#FEF3C7] dark:bg-[#5C3808] text-[#B45309] dark:text-[#FCD34D]',
    borderClasses: 'border-[#C98A2B]/35 dark:border-[#F59E0B]/35',
  },
  error: {
    category: 'error',
    label: 'Error',
    shortLabel: 'Error',
    iconKey: 'alert-circle',
    defaultPriority: 'urgent',
    defaultSound: 'error_alert',
    badgeClasses:
      'bg-[#FCEDEA] dark:bg-[#5C1C18] text-[#8C261F] dark:text-[#FECACA] border-[#B64A42]/35 dark:border-[#F87171]/35',
    surfaceClasses:
      'bg-[#FDF4F2] dark:bg-[#331311] border-[#B64A42]/30 dark:border-[#F87171]/30',
    iconBoxClasses:
      'bg-[#FEE2E2] dark:bg-[#6E211D] text-[#B91C1C] dark:text-[#FCA5A5]',
    borderClasses: 'border-[#B64A42]/35 dark:border-[#F87171]/35',
  },
  security: {
    category: 'security',
    label: 'Security',
    shortLabel: 'Security',
    iconKey: 'shield-check',
    defaultPriority: 'urgent',
    defaultSound: 'important_warning',
    badgeClasses:
      'bg-[#EEF2FF] dark:bg-[#1E2552] text-[#3730A3] dark:text-[#C7D2FE] border-[#4338CA]/25 dark:border-[#818CF8]/30',
    surfaceClasses:
      'bg-[#F5F7FF] dark:bg-[#141A3B] border-[#4338CA]/20 dark:border-[#818CF8]/25',
    iconBoxClasses:
      'bg-[#E0E7FF] dark:bg-[#2B3475] text-[#3730A3] dark:text-[#A5B4FC]',
    borderClasses: 'border-[#4338CA]/25 dark:border-[#818CF8]/30',
  },
  account: {
    category: 'account',
    label: 'Account',
    shortLabel: 'Account',
    iconKey: 'user-check',
    defaultPriority: 'normal',
    defaultSound: 'action_complete',
    badgeClasses:
      'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/25 dark:border-[#72C8C0]/30',
    surfaceClasses:
      'bg-[#F2FAF8] dark:bg-[#0D2726] border-[#0F6B66]/20 dark:border-[#72C8C0]/25',
    iconBoxClasses:
      'bg-[#D2F2EE] dark:bg-[#115E59] text-[#0F6B66] dark:text-[#72C8C0]',
    borderClasses: 'border-[#0F6B66]/25 dark:border-[#72C8C0]/30',
  },
  payment_subscription: {
    category: 'payment_subscription',
    label: 'Payment & Plan',
    shortLabel: 'Billing',
    iconKey: 'credit-card',
    defaultPriority: 'normal',
    defaultSound: 'action_complete',
    badgeClasses:
      'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#99F6E4] border-[#0F766E]/25 dark:border-[#2DD4BF]/30',
    surfaceClasses:
      'bg-[#F1FAF8] dark:bg-[#0C2B28] border-[#0F766E]/20 dark:border-[#2DD4BF]/25',
    iconBoxClasses:
      'bg-[#CCFBF1] dark:bg-[#115E59] text-[#0F766E] dark:text-[#5EEAD4]',
    borderClasses: 'border-[#0F766E]/25 dark:border-[#2DD4BF]/30',
  },
  sync_offline: {
    category: 'sync_offline',
    label: 'Sync & Offline',
    shortLabel: 'Sync',
    iconKey: 'refresh-cw',
    defaultPriority: 'normal',
    defaultSound: 'sync_complete',
    badgeClasses:
      'bg-[#E6F5F8] dark:bg-[#0E3742] text-[#0E6073] dark:text-[#A5F3FC] border-[#0E7490]/25 dark:border-[#22D3EE]/30',
    surfaceClasses:
      'bg-[#F2FAFC] dark:bg-[#0A262E] border-[#0E7490]/20 dark:border-[#22D3EE]/25',
    iconBoxClasses:
      'bg-[#CFFAFE] dark:bg-[#155E75] text-[#0E7490] dark:text-[#67E8F9]',
    borderClasses: 'border-[#0E7490]/25 dark:border-[#22D3EE]/30',
  },
  update_release: {
    category: 'update_release',
    label: 'Update & Release',
    shortLabel: 'Release',
    iconKey: 'sparkles',
    defaultPriority: 'low',
    defaultSound: 'new_notification',
    badgeClasses:
      'bg-[#EAF4FB] dark:bg-[#10334A] text-[#0369A1] dark:text-[#BAE6FD] border-[#0284C7]/25 dark:border-[#38BDF8]/30',
    surfaceClasses:
      'bg-[#F3F9FD] dark:bg-[#0D2433] border-[#0284C7]/20 dark:border-[#38BDF8]/25',
    iconBoxClasses:
      'bg-[#E0F2FE] dark:bg-[#075985] text-[#0369A1] dark:text-[#7DD3FC]',
    borderClasses: 'border-[#0284C7]/25 dark:border-[#38BDF8]/30',
  },
  feedback_support: {
    category: 'feedback_support',
    label: 'Feedback & Support',
    shortLabel: 'Feedback',
    iconKey: 'message-square',
    defaultPriority: 'low',
    defaultSound: 'action_complete',
    badgeClasses:
      'bg-[#F6EEFD] dark:bg-[#32194D] text-[#6B21A8] dark:text-[#E9D5FF] border-[#7E22CE]/25 dark:border-[#C084FC]/30',
    surfaceClasses:
      'bg-[#FAF5FE] dark:bg-[#231236] border-[#7E22CE]/20 dark:border-[#C084FC]/25',
    iconBoxClasses:
      'bg-[#F3E8FF] dark:bg-[#4C1D95] text-[#7E22CE] dark:text-[#D8B4FE]',
    borderClasses: 'border-[#7E22CE]/25 dark:border-[#C084FC]/30',
  },
  admin_alert: {
    category: 'admin_alert',
    label: 'System Alert',
    shortLabel: 'System',
    iconKey: 'bell-ring',
    defaultPriority: 'high',
    defaultSound: 'important_warning',
    badgeClasses:
      'bg-[#EEF2F6] dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] border-[#475569]/25 dark:border-[#94A3B8]/30',
    surfaceClasses:
      'bg-[#F8FAFC] dark:bg-[#15202E] border-[#475569]/20 dark:border-[#94A3B8]/25',
    iconBoxClasses:
      'bg-[#E2E8F0] dark:bg-[#334155] text-[#1E293B] dark:text-[#E2E8F0]',
    borderClasses: 'border-[#475569]/25 dark:border-[#94A3B8]/30',
  },
};

export const ALL_NOTIFICATION_CATEGORIES = Object.keys(
  NOTIFICATION_CATEGORY_META,
) as NotificationCategory[];

export const PRIORITY_WEIGHT: Record<NotificationPriority, number> = {
  urgent: 4,
  high: 3,
  normal: 2,
  low: 1,
};

export const PRIORITY_BADGE_CLASSES: Record<
  NotificationPriority,
  { label: string; classes: string }
> = {
  urgent: {
    label: 'Urgent',
    classes: 'bg-[#FCEDEA] dark:bg-[#5C1C18] text-[#8C261F] dark:text-[#FECACA]',
  },
  high: {
    label: 'High',
    classes: 'bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A]',
  },
  normal: {
    label: 'Standard',
    classes: 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#475569] dark:text-[#CBD5E1]',
  },
  low: {
    label: 'Low',
    classes: 'bg-[#F1F5F9] dark:bg-[#1A2931] text-[#526571] dark:text-[#94A3B8]',
  },
};

export type SubscriptionUiState = 'free_pilot' | 'trial' | 'active_plan' | 'grace_period' | 'paused';

export const SUBSCRIPTION_STATE_META: Record<
  SubscriptionUiState,
  { label: string; classes: string }
> = {
  free_pilot: {
    label: 'Free Student Pilot',
    classes: 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/25',
  },
  trial: {
    label: 'Preview Trial',
    classes: 'bg-[#EAF2F9] dark:bg-[#16324A] text-[#1E4768] dark:text-[#BFDBFE] border-[#356F9D]/25',
  },
  active_plan: {
    label: 'Active Plan',
    classes: 'bg-[#E6F4EA] dark:bg-[#103324] text-[#14532D] dark:text-[#86EFAC] border-[#166534]/25',
  },
  grace_period: {
    label: 'Renewal Attention',
    classes: 'bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border-[#C98A2B]/35',
  },
  paused: {
    label: 'Paused',
    classes: 'bg-[#F1F5F9] dark:bg-[#1E2D36] text-[#475569] dark:text-[#CBD5E1] border-[#64748B]/25',
  },
};

export type MotionPreferenceMode = 'system' | 'reduce' | 'no-preference';

export interface MotionSystemTokens {
  durationsMs: {
    instant: number;
    fast: number;
    standard: number;
    emphasis: number;
    drawer: number;
  };
  easing: {
    standard: string;
    emphasized: string;
  };
  reducedMotionFallbackMs: number;
}

export const CASEQUILL_MOTION_TOKENS: MotionSystemTokens = {
  durationsMs: {
    instant: 100,
    fast: 150,
    standard: 190,
    emphasis: 220,
    drawer: 220,
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    emphasized: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  reducedMotionFallbackMs: 0,
};

export function resolveEffectiveReducedMotion(
  mode: MotionPreferenceMode | undefined,
  osPrefersReduced: boolean,
): boolean {
  if (mode === 'reduce') return true;
  if (mode === 'no-preference') return false;
  return osPrefersReduced;
}

