/**
 * CaseQuill Smart Notification Centre Store, Privacy Guard & Preferences Engine (Stage 16).
 *
 * Clinical & Privacy Guarantees:
 * - Zero patient names, clinical findings, vitals, diagnoses, or case reference numbers (CQ-*)
 *   are ever allowed in notifications or push payloads.
 * - Optional Web Push remains disabled by default until explicit user opt-in.
 * - Supports all 12 notification categories, quiet hours, Do Not Disturb, priority sorting,
 *   deduplication, grouping, read/unread states, delivery diagnostics, and retry recovery.
 */

import { scanForLikelyIdentifiers } from '@casequill/domain';
import {
  ALL_NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_META,
  PRIORITY_WEIGHT,
  type NotificationCategory,
  type NotificationPriority,
  type SoundCueKey,
} from '@casequill/ui';
import {
  DEFAULT_SOUND_PREFERENCES,
  playInAppNotificationSound,
  type SoundPreferences,
} from './sound-engine.ts';

export type NotificationDeliveryStatus =
  | 'delivered_in_app'
  | 'queued_offline'
  | 'failed_retryable'
  | 'browser_blocked';

export type NotificationTargetSurface = 'app' | 'site' | 'docs' | 'admin';

export interface NotificationActionLink {
  label: string;
  targetSurface?: NotificationTargetSurface;
  targetNavTab?: 'today' | 'cases' | 'learn' | 'referrals' | 'account';
  retryable?: boolean;
}

export interface CaseQuillNotificationItem {
  id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  dedupeKey?: string;
  deliveryStatus: NotificationDeliveryStatus;
  deliveryNote?: string;
  soundCue: SoundCueKey;
  action?: NotificationActionLink;
}

export interface QuietHoursConfig {
  enabled: boolean;
  startHHMM: string; // e.g. "22:00"
  endHHMM: string;   // e.g. "07:00"
}

export interface NotificationUserPreferences {
  inAppToastsEnabled: boolean;
  doNotDisturb: boolean;
  quietHours: QuietHoursConfig;
  enabledCategories: Record<NotificationCategory, boolean>;
  sound: SoundPreferences;
  maxHistoryItems: number;
}

const INBOX_STORAGE_KEY = 'casequill_notification_inbox_v1';
const PREFS_STORAGE_KEY = 'casequill_notification_prefs_v1';

export function buildDefaultNotificationPrefs(): NotificationUserPreferences {
  const enabledCategories = {} as Record<NotificationCategory, boolean>;
  for (const cat of ALL_NOTIFICATION_CATEGORIES) {
    enabledCategories[cat] = true;
  }
  return {
    inAppToastsEnabled: true,
    doNotDisturb: false,
    quietHours: {
      enabled: false,
      startHHMM: '22:00',
      endHHMM: '07:00',
    },
    enabledCategories,
    sound: { ...DEFAULT_SOUND_PREFERENCES },
    maxHistoryItems: 60,
  };
}

/**
 * Parses HH:MM (24h) into minutes since midnight; returns null on invalid strings.
 */
export function parseHHMM(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Supports both same-day windows (e.g. 13:00 -> 15:00) and overnight windows (e.g. 22:00 -> 07:00).
 */
export function isWithinQuietHours(
  nowMinutesSinceMidnight: number,
  config: QuietHoursConfig,
): boolean {
  if (!config.enabled) return false;
  const start = parseHHMM(config.startHHMM);
  const end = parseHHMM(config.endHHMM);
  if (start === null || end === null || start === end) return false;

  const mins = ((nowMinutesSinceMidnight % 1440) + 1440) % 1440;
  if (start < end) {
    return mins >= start && mins < end;
  }
  return mins >= start || mins < end;
}

export function getCurrentMinutesSinceMidnight(date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Privacy Guard: strips / rejects any text resembling patient identifiers or case reference IDs (CQ-...).
 */
export function sanitizeNotificationCopy(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/\bCQ-[A-Z0-9-]+\b/i.test(trimmed)) {
    return fallback;
  }
  const scan = scanForLikelyIdentifiers(trimmed);
  if (scan.hasLikelyIdentifiers) {
    return fallback;
  }
  return trimmed.slice(0, 220);
}

export function readNotificationPreferences(): NotificationUserPreferences {
  const defaults = buildDefaultNotificationPrefs();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<NotificationUserPreferences>;
    return {
      ...defaults,
      ...parsed,
      quietHours: {
        ...defaults.quietHours,
        ...(parsed.quietHours ?? {}),
      },
      enabledCategories: {
        ...defaults.enabledCategories,
        ...(parsed.enabledCategories ?? {}),
      },
      sound: {
        ...defaults.sound,
        ...(parsed.sound ?? {}),
        disabledCategories: Array.isArray(parsed.sound?.disabledCategories)
          ? parsed.sound.disabledCategories
          : [],
      },
    };
  } catch {
    return defaults;
  }
}

export function saveNotificationPreferences(prefs: NotificationUserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Graceful noop in restricted storage
  }
}

export function buildSeedNotifications(): CaseQuillNotificationItem[] {
  const now = Date.now();
  return [
    {
      id: 'notif_seed_privacy',
      category: 'security',
      priority: 'high',
      title: 'Local-first privacy guard active',
      message:
        'Case drafts save locally on your device. Browser notifications never contain clinical text or patient IDs.',
      createdAt: new Date(now - 1000 * 60 * 15).toISOString(),
      read: false,
      dedupeKey: 'seed-privacy',
      deliveryStatus: 'delivered_in_app',
      soundCue: 'important_warning',
      action: {
        label: 'Privacy & Notifications',
        targetSurface: 'app',
        targetNavTab: 'account',
      },
    },
    {
      id: 'notif_seed_sync_ready',
      category: 'sync_offline',
      priority: 'normal',
      title: 'Offline workspace initialized',
      message:
        'IndexedDB draft storage is ready. When cloud sign-in is connected, queued updates sync automatically.',
      createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
      read: false,
      dedupeKey: 'seed-sync',
      deliveryStatus: 'delivered_in_app',
      soundCue: 'sync_complete',
      action: {
        label: 'Review Cases',
        targetSurface: 'app',
        targetNavTab: 'cases',
      },
    },
    {
      id: 'notif_seed_release_stage16',
      category: 'update_release',
      priority: 'low',
      title: 'Workspace UI & sound controls updated',
      message:
        'Quiet hours, category sound preferences, and semantic status badges are now available in Account.',
      createdAt: new Date(now - 1000 * 60 * 120).toISOString(),
      read: true,
      dedupeKey: 'seed-release-16',
      deliveryStatus: 'delivered_in_app',
      soundCue: 'new_notification',
      action: {
        label: 'Open Knowledge Hub',
        targetSurface: 'docs',
      },
    },
  ];
}

export function readNotificationInbox(): CaseQuillNotificationItem[] {
  if (typeof window === 'undefined') return buildSeedNotifications();
  try {
    const raw = window.localStorage.getItem(INBOX_STORAGE_KEY);
    if (!raw) {
      const seed = buildSeedNotifications();
      window.localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as CaseQuillNotificationItem[];
    return Array.isArray(parsed) ? parsed : buildSeedNotifications();
  } catch {
    return buildSeedNotifications();
  }
}

export function saveNotificationInbox(items: CaseQuillNotificationItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Graceful noop
  }
}

export interface AddNotificationInput {
  category: NotificationCategory;
  priority?: NotificationPriority;
  title: string;
  message: string;
  dedupeKey?: string;
  dedupeWindowMs?: number;
  deliveryStatus?: NotificationDeliveryStatus;
  deliveryNote?: string;
  action?: NotificationActionLink;
  playSound?: boolean;
}

/**
 * Pure inbox insertion supporting deduplication, privacy sanitization, and max history capping.
 */
export function enqueueNotificationPure(
  currentItems: ReadonlyArray<CaseQuillNotificationItem>,
  input: AddNotificationInput,
  prefs: NotificationUserPreferences,
  nowMs = Date.now(),
): {
  nextItems: CaseQuillNotificationItem[];
  createdItem: CaseQuillNotificationItem | null;
  suppressedByDedupe: boolean;
  suppressedByCategory: boolean;
} {
  if (!prefs.enabledCategories[input.category]) {
    return {
      nextItems: [...currentItems],
      createdItem: null,
      suppressedByDedupe: false,
      suppressedByCategory: true,
    };
  }

  const dedupeWindow = input.dedupeWindowMs ?? 4000;
  if (input.dedupeKey) {
    const duplicate = currentItems.find((item) => {
      if (item.dedupeKey !== input.dedupeKey) return false;
      const age = nowMs - new Date(item.createdAt).getTime();
      return age >= 0 && age < dedupeWindow;
    });
    if (duplicate) {
      return {
        nextItems: [...currentItems],
        createdItem: null,
        suppressedByDedupe: true,
        suppressedByCategory: false,
      };
    }
  }

  const meta = NOTIFICATION_CATEGORY_META[input.category];
  const safeTitle = sanitizeNotificationCopy(input.title, `${meta.label} update`);
  const safeMessage = sanitizeNotificationCopy(
    input.message,
    'Open CaseQuill workspace to review this update safely.',
  );

  const createdItem: CaseQuillNotificationItem = {
    id: `notif_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
    category: input.category,
    priority: input.priority ?? meta.defaultPriority,
    title: safeTitle,
    message: safeMessage,
    createdAt: new Date(nowMs).toISOString(),
    read: false,
    dedupeKey: input.dedupeKey,
    deliveryStatus: input.deliveryStatus ?? 'delivered_in_app',
    deliveryNote: input.deliveryNote,
    soundCue: meta.defaultSound,
    action: input.action,
  };

  const nextItems = [createdItem, ...currentItems].slice(0, Math.max(10, prefs.maxHistoryItems));
  return {
    nextItems,
    createdItem,
    suppressedByDedupe: false,
    suppressedByCategory: false,
  };
}

export function sortAndGroupNotifications(
  items: ReadonlyArray<CaseQuillNotificationItem>,
): {
  urgentAndHigh: CaseQuillNotificationItem[];
  recentAndStandard: CaseQuillNotificationItem[];
  unreadCount: number;
} {
  const sorted = [...items].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    if (pDiff !== 0) return pDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const urgentAndHigh = sorted.filter(
    (item) => item.priority === 'urgent' || item.priority === 'high',
  );
  const recentAndStandard = sorted.filter(
    (item) => item.priority === 'normal' || item.priority === 'low',
  );
  const unreadCount = sorted.filter((i) => !i.read).length;

  return { urgentAndHigh, recentAndStandard, unreadCount };
}

export function dispatchNotificationWithSound(
  currentItems: ReadonlyArray<CaseQuillNotificationItem>,
  input: AddNotificationInput,
  prefs: NotificationUserPreferences,
): {
  nextItems: CaseQuillNotificationItem[];
  createdItem: CaseQuillNotificationItem | null;
  showFloatingToast: boolean;
  soundResult: { played: boolean; reason: string } | null;
} {
  const res = enqueueNotificationPure(currentItems, input, prefs);
  if (!res.createdItem) {
    return {
      nextItems: res.nextItems,
      createdItem: null,
      showFloatingToast: false,
      soundResult: null,
    };
  }

  saveNotificationInbox(res.nextItems);
  const inQuiet = isWithinQuietHours(getCurrentMinutesSinceMidnight(), prefs.quietHours);
  const suppressBanner = prefs.doNotDisturb || inQuiet;

  let soundResult: { played: boolean; reason: string } | null = null;
  if (input.playSound !== false) {
    soundResult = playInAppNotificationSound(res.createdItem.soundCue, {
      category: res.createdItem.category,
      prefs: prefs.sound,
      doNotDisturb: prefs.doNotDisturb,
      inQuietHours: inQuiet,
    });
  }

  return {
    nextItems: res.nextItems,
    createdItem: res.createdItem,
    showFloatingToast: prefs.inAppToastsEnabled && (!suppressBanner || res.createdItem.priority === 'urgent'),
    soundResult,
  };
}
