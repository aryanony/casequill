import { describe, expect, it, beforeEach } from 'vitest';
import {
  ALL_NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_META,
  PRIORITY_WEIGHT,
} from '../../packages/ui/src/semantic-tokens.ts';
import {
  buildDefaultNotificationPrefs,
  enqueueNotificationPure,
  isWithinQuietHours,
  parseHHMM,
  sanitizeNotificationCopy,
  sortAndGroupNotifications,
} from '../../apps/app/src/lib/notification-center.ts';
import { isPushNotificationCopySafe } from '../../apps/app/src/lib/notifications.ts';
import {
  evaluateSoundPlayback,
  resetSoundThrottleForTests,
  SOUND_LIBRARY,
} from '../../apps/app/src/lib/sound-engine.ts';

describe('Stage 16 — Semantic Tokens, Notification Store, Quiet Hours & Web Audio Guard', () => {
  beforeEach(() => {
    resetSoundThrottleForTests();
  });

  it('defines complete semantic metadata, icons, and sound cues for all 12 categories', () => {
    expect(ALL_NOTIFICATION_CATEGORIES).toHaveLength(12);
    for (const category of ALL_NOTIFICATION_CATEGORIES) {
      const meta = NOTIFICATION_CATEGORY_META[category];
      expect(meta).toBeDefined();
      expect(meta.iconKey.length).toBeGreaterThan(2);
      expect(SOUND_LIBRARY[meta.defaultSound]).toBeDefined();
      expect(meta.badgeClasses).toContain('dark:');
      expect(meta.surfaceClasses).toContain('dark:');
    }
  });

  it('evaluates same-day and overnight quiet hours accurately', () => {
    expect(parseHHMM('22:00')).toBe(22 * 60);
    expect(parseHHMM('invalid')).toBeNull();

    const overnight = { enabled: true, startHHMM: '22:00', endHHMM: '07:00' };
    expect(isWithinQuietHours(23 * 60 + 30, overnight)).toBe(true);
    expect(isWithinQuietHours(2 * 60, overnight)).toBe(true);
    expect(isWithinQuietHours(12 * 60, overnight)).toBe(false);
    expect(isWithinQuietHours(7 * 60, overnight)).toBe(false);

    const sameDay = { enabled: true, startHHMM: '13:00', endHHMM: '15:30' };
    expect(isWithinQuietHours(14 * 60, sameDay)).toBe(true);
    expect(isWithinQuietHours(16 * 60, sameDay)).toBe(false);
    expect(isWithinQuietHours(14 * 60, { ...sameDay, enabled: false })).toBe(false);
  });

  it('strips clinical case refs (CQ-*) and potential PII identifiers from notifications', () => {
    expect(
      sanitizeNotificationCopy('Draft CQ-2026-09 updated for ward rounds', 'Fallback update'),
    ).toBe('Fallback update');
    expect(
      sanitizeNotificationCopy('Call +91 9876543210 about patient update', 'Fallback update'),
    ).toBe('Fallback update');
    expect(
      sanitizeNotificationCopy('Local drafts JSON exported cleanly.', 'Fallback update'),
    ).toBe('Local drafts JSON exported cleanly.');

    expect(isPushNotificationCopySafe('Sync Complete', 'Your offline workspace is up to date.')).toBe(true);
    expect(isPushNotificationCopySafe('Update CQ-SYN1-M', 'Check note')).toBe(false);
    expect(isPushNotificationCopySafe('Patient diagnosis note', 'Body')).toBe(false);
  });

  it('deduplicates repeated notifications within window and respects muted categories', () => {
    const prefs = buildDefaultNotificationPrefs();
    const t0 = 1_700_000_000_000;

    const first = enqueueNotificationPure(
      [],
      {
        category: 'sync_offline',
        title: 'Offline backup ready',
        message: 'All local items verified.',
        dedupeKey: 'sync-ok',
        dedupeWindowMs: 5000,
      },
      prefs,
      t0,
    );
    expect(first.createdItem).not.toBeNull();
    expect(first.suppressedByDedupe).toBe(false);

    const duplicate = enqueueNotificationPure(
      first.nextItems,
      {
        category: 'sync_offline',
        title: 'Offline backup ready',
        message: 'All local items verified.',
        dedupeKey: 'sync-ok',
        dedupeWindowMs: 5000,
      },
      prefs,
      t0 + 2000,
    );
    expect(duplicate.createdItem).toBeNull();
    expect(duplicate.suppressedByDedupe).toBe(true);

    prefs.enabledCategories.reminder = false;
    const muted = enqueueNotificationPure(
      first.nextItems,
      {
        category: 'reminder',
        title: 'Study reminder',
        message: 'Review viva cue cards.',
      },
      prefs,
      t0 + 6000,
    );
    expect(muted.createdItem).toBeNull();
    expect(muted.suppressedByCategory).toBe(true);
  });

  it('groups urgent/high notifications separately and sorts unread + higher priority first', () => {
    const prefs = buildDefaultNotificationPrefs();
    expect(prefs.enabledCategories.information).toBe(false);
    expect(prefs.enabledCategories.update_release).toBe(false);
    expect(prefs.sound.soundsEnabled).toBe(false);
    prefs.enabledCategories.information = true;
    const base = 1_700_000_000_000;
    const r1 = enqueueNotificationPure(
      [],
      { category: 'information', priority: 'low', title: 'Info', message: 'Low note' },
      prefs,
      base,
    );
    const r2 = enqueueNotificationPure(
      r1.nextItems,
      { category: 'security', priority: 'urgent', title: 'Urgent', message: 'Security action' },
      prefs,
      base + 1000,
    );
    const items = r2.nextItems.map((i) =>
      i.title === 'Info' ? { ...i, read: true } : i,
    );

    const grouped = sortAndGroupNotifications(items);
    expect(PRIORITY_WEIGHT.urgent).toBeGreaterThan(PRIORITY_WEIGHT.low);
    expect(grouped.unreadCount).toBe(1);
    expect(grouped.urgentAndHigh.map((i) => i.title)).toEqual(['Urgent']);
    expect(grouped.recentAndStandard.map((i) => i.title)).toEqual(['Info']);
  });

  it('enforces DND, quiet hours, master mute, category mute, throttling, and reduced-motion softening', () => {
    const baseSoundPrefs = {
      soundsEnabled: true,
      masterMuted: false,
      volume: 0.8,
      disabledCategories: [] as Array<'warning'>,
    };

    const ok = evaluateSoundPlayback({
      cue: 'success_confirm',
      category: 'success',
      prefs: baseSoundPrefs,
      doNotDisturb: false,
      inQuietHours: false,
      prefersReducedMotion: false,
      audioSupported: true,
      nowMs: 5000,
      lastPlayedMs: 1000,
    });
    expect(ok.shouldPlay).toBe(true);
    expect(ok.effectiveVolume).toBe(0.8);

    const attenuated = evaluateSoundPlayback({
      cue: 'success_confirm',
      category: 'success',
      prefs: baseSoundPrefs,
      doNotDisturb: false,
      inQuietHours: false,
      prefersReducedMotion: true,
      audioSupported: true,
      nowMs: 5000,
      lastPlayedMs: 1000,
    });
    expect(attenuated.shouldPlay).toBe(true);
    expect(attenuated.effectiveVolume).toBeLessThanOrEqual(0.2);

    expect(
      evaluateSoundPlayback({
        cue: 'new_notification',
        category: 'information',
        prefs: { ...baseSoundPrefs, masterMuted: true },
        doNotDisturb: false,
        inQuietHours: false,
        prefersReducedMotion: false,
        audioSupported: true,
        nowMs: 5000,
        lastPlayedMs: 1000,
      }).reason,
    ).toBe('master_muted');

    expect(
      evaluateSoundPlayback({
        cue: 'important_warning',
        category: 'warning',
        prefs: { ...baseSoundPrefs, disabledCategories: ['warning'] },
        doNotDisturb: false,
        inQuietHours: false,
        prefersReducedMotion: false,
        audioSupported: true,
        nowMs: 5000,
        lastPlayedMs: 1000,
      }).reason,
    ).toBe('category_muted');

    expect(
      evaluateSoundPlayback({
        cue: 'new_notification',
        category: 'information',
        prefs: baseSoundPrefs,
        doNotDisturb: false,
        inQuietHours: true,
        prefersReducedMotion: false,
        audioSupported: true,
        nowMs: 5000,
        lastPlayedMs: 1000,
      }).reason,
    ).toBe('quiet_hours');

    expect(
      evaluateSoundPlayback({
        cue: 'new_notification',
        category: 'information',
        prefs: baseSoundPrefs,
        doNotDisturb: true,
        inQuietHours: false,
        prefersReducedMotion: false,
        audioSupported: true,
        nowMs: 5000,
        lastPlayedMs: 1000,
      }).reason,
    ).toBe('dnd_active');

    expect(
      evaluateSoundPlayback({
        cue: 'new_notification',
        category: 'information',
        prefs: baseSoundPrefs,
        doNotDisturb: false,
        inQuietHours: false,
        prefersReducedMotion: false,
        audioSupported: true,
        nowMs: 1100,
        lastPlayedMs: 1000,
      }).reason,
    ).toBe('throttled');
  });
});
