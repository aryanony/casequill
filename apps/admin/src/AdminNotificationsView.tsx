import React, { useState } from 'react';
import { scanForLikelyIdentifiers } from '@casequill/domain';
import {
  NOTIFICATION_CATEGORY_META,
  NotificationCategoryBadge,
  NotificationIcon,
  SelectDropdown,
  StatusBadge,
  ToggleSwitch,
  type NotificationCategory,
  type NotificationIconKey,
  type NotificationPriority,
  type SoundCueKey,
} from '@casequill/ui';
import {
  Bell,
  Clock,
  Lock,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { isPushNotificationCopySafe } from '../../app/src/lib/notifications.ts';
import { SOUND_LIBRARY } from '../../app/src/lib/sound-engine.ts';
import type {
  AdminAuditRecord,
  FailedNotificationLogItem,
  NotificationTemplateRule,
  QuietHoursGovernancePolicy,
} from './admin-store.ts';

export interface AdminNotificationsViewProps {
  templates: NotificationTemplateRule[];
  failedEvents: FailedNotificationLogItem[];
  quietPolicy: QuietHoursGovernancePolicy;
  auditEvents?: AdminAuditRecord[];
  pushBackendConfigured: boolean;
  onSaveTemplate: (
    category: NotificationCategory,
    patch: Partial<NotificationTemplateRule>,
  ) => { ok: boolean; error?: string };
  onRetryFailedEvent: (id: string) => void;
  onUpdateQuietPolicy: (next: QuietHoursGovernancePolicy) => void;
}

const PRIORITY_OPTIONS: Array<{ value: NotificationPriority; label: string }> = [
  { value: 'urgent', label: 'Urgent (Bypass Quiet Window)' },
  { value: 'high', label: 'High (Priority Section)' },
  { value: 'normal', label: 'Normal (Standard Feed)' },
  { value: 'low', label: 'Low (Quiet History)' },
];

const SOUND_OPTIONS: Array<{ value: SoundCueKey; label: string }> = Object.values(SOUND_LIBRARY).map(
  (cue) => ({
    value: cue.key,
    label: cue.label,
  }),
);

const ICON_OPTIONS: Array<{ value: NotificationIconKey; label: string }> = [
  { value: 'check-circle', label: 'Check Circle (Success)' },
  { value: 'info', label: 'Info Circle (Information)' },
  { value: 'clock', label: 'Clock / Reminder' },
  { value: 'alert-triangle', label: 'Warning Triangle' },
  { value: 'alert-circle', label: 'Error Alert Circle' },
  { value: 'shield-check', label: 'Shield Check (Security)' },
  { value: 'user-check', label: 'User Check (Account)' },
  { value: 'credit-card', label: 'Payment Card' },
  { value: 'refresh-cw', label: 'Sync Arrows' },
  { value: 'sparkles', label: 'Release Sparkles' },
  { value: 'message-square', label: 'Feedback Message' },
  { value: 'bell-ring', label: 'System Bell' },
];

export const AdminNotificationsView: React.FC<AdminNotificationsViewProps> = ({
  templates,
  failedEvents,
  quietPolicy,
  auditEvents = [],
  pushBackendConfigured,
  onSaveTemplate,
  onRetryFailedEvent,
  onUpdateQuietPolicy,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory>(
    templates[0]?.category ?? 'success',
  );
  const current =
    templates.find((t) => t.category === selectedCategory) ?? templates[0];

  const [draftTitle, setDraftTitle] = useState(current?.templateTitle ?? '');
  const [draftBody, setDraftBody] = useState(current?.templateBody ?? '');
  const [draftPriority, setDraftPriority] = useState<NotificationPriority>(
    current?.priority ?? 'normal',
  );
  const [draftSound, setDraftSound] = useState<SoundCueKey>(
    current?.defaultSound ?? 'new_notification',
  );
  const [draftIconKey, setDraftIconKey] = useState<NotificationIconKey>(
    current?.iconKey ?? 'bell-ring',
  );
  const [draftChannels, setDraftChannels] = useState<Array<'in_app' | 'web_push'>>(
    current?.channels ?? ['in_app'],
  );
  const [draftEnabled, setDraftEnabled] = useState<boolean>(current?.enabled ?? true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveConfirmMsg, setSaveConfirmMsg] = useState<string | null>(null);

  const selectCategory = (cat: NotificationCategory) => {
    setSelectedCategory(cat);
    const next = templates.find((t) => t.category === cat);
    if (next) {
      setDraftTitle(next.templateTitle);
      setDraftBody(next.templateBody);
      setDraftPriority(next.priority);
      setDraftSound(next.defaultSound);
      setDraftIconKey(next.iconKey);
      setDraftChannels(next.channels);
      setDraftEnabled(next.enabled);
    }
    setValidationError(null);
    setSaveConfirmMsg(null);
  };

  const toggleChannel = (channel: 'in_app' | 'web_push', checked: boolean) => {
    setDraftChannels((prev) => {
      if (checked) {
        return prev.includes(channel) ? prev : [...prev, channel];
      }
      const next = prev.filter((c) => c !== channel);
      return next.length > 0 ? next : ['in_app'];
    });
  };

  const handleSave = () => {
    setValidationError(null);
    setSaveConfirmMsg(null);
    const safeByKeyword = isPushNotificationCopySafe(draftTitle, draftBody);
    const piiCheck = scanForLikelyIdentifiers(`${draftTitle} ${draftBody}`);
    if (!safeByKeyword || piiCheck.hasLikelyIdentifiers) {
      setValidationError(
        'Blocked by Privacy Guard: Notification templates cannot contain patient words, case refs (CQ-*), MRN/UHID/ABHA, or identifiers.',
      );
      return;
    }
    const res = onSaveTemplate(selectedCategory, {
      templateTitle: draftTitle.trim(),
      templateBody: draftBody.trim(),
      priority: draftPriority,
      defaultSound: draftSound,
      iconKey: draftIconKey,
      channels: draftChannels,
      enabled: draftEnabled,
    });
    if (!res.ok) {
      setValidationError(res.error ?? 'Template save blocked by governance policy.');
      return;
    }
    setSaveConfirmMsg(`Saved governance template for "${current.label}".`);
  };

  const notifAuditTrail = auditEvents
    .filter((ev) => ev.action.startsWith('notifications.'))
    .slice(0, 6);

  const enabledCount = templates.filter((t) => t.enabled).length;
  const unresolvedFailures = failedEvents.filter((f) => f.status === 'failed').length;

  return (
    <section
      aria-label="Notification governance and delivery operations"
      data-testid="admin-notifications-ops"
      className="flex flex-col gap-5"
    >
      {/* Strict Zero-Clinical-Text Governance Notice */}
      <div className="rounded-xl bg-[#EEF2FF] dark:bg-[#1E2552]/60 border border-[#4338CA]/25 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#3730A3] dark:text-[#C7D2FE] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0 max-w-prose space-y-1 text-xs text-[#3730A3] dark:text-[#C7D2FE]">
          <div className="font-bold">
            Zero-Clinical-Text Notification Policy &amp; Visual Language Governance
          </div>
          <p className="leading-relaxed">
            Templates below enforce strict clinical isolation (no case refs, patient names, or diagnoses).
            User preferences remain device-local and opt-in; Web Push VAPID delivery is{' '}
            <strong>{pushBackendConfigured ? 'configured' : 'inactive until staging keys are set'}</strong>.
          </p>
        </div>
      </div>

      {/* Summary Telemetry Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            Category Templates
          </div>
          <div className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
            {enabledCount} / {templates.length} Active
          </div>
          <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Unified semantic colour + Lucide icons
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            Failed / Retry Queue
          </div>
          <div className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
            {unresolvedFailures} Pending
          </div>
          <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Zero clinical text in diagnostic logs
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            Default Quiet Hours
          </div>
          <div className="font-headline text-xl font-bold font-mono-code text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
            {quietPolicy.defaultStartHHMM} – {quietPolicy.defaultEndHHMM}
          </div>
          <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            {quietPolicy.allowUserOverride ? 'Learner override permitted' : 'Policy locked'}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            User Opt-In Consent
          </div>
          <div className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Disabled by Default
          </div>
          <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Explicit consent required for OS push
          </div>
        </div>
      </div>

      {/* Category Gallery + Template & Priority Editor (Golden Ratio 1 : 1.618) */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,1fr)_minmax(0,1.618fr)] gap-6 items-start">
        <div className="min-w-0 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              All 12 Semantic Categories
            </h2>
            <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] shrink-0">
              Click to configure
            </span>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {templates.map((tpl) => {
              const active = tpl.category === selectedCategory;
              const meta = NOTIFICATION_CATEGORY_META[tpl.category];
              return (
                <button
                  key={tpl.category}
                  type="button"
                  onClick={() => selectCategory(tpl.category)}
                  data-testid={`admin-notif-cat-${tpl.category}`}
                  className={`w-full text-left rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E6F3F1]/70 dark:bg-[#084E4A]/40 border-[#0F6B66] dark:border-[#72C8C0]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBoxClasses}`}
                    >
                      <NotificationIcon iconKey={tpl.iconKey} className="w-3.5 h-3.5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                        {tpl.label}
                      </div>
                      <div className="text-[10px] font-mono-code text-[#526571] dark:text-[#A3B4BE] truncate">
                        priority={tpl.priority} · sound={tpl.defaultSound}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                      tpl.enabled
                        ? 'bg-[#E6F4EA] dark:bg-[#103324] text-[#14532D] dark:text-[#86EFAC]'
                        : 'bg-[#EEF2F4] dark:bg-[#1A2931] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {tpl.enabled ? 'On' : 'Off'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Editor Pane */}
        <div className="min-w-0 flex flex-col gap-5">
          {current && (
            <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <Bell className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                  <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Template &amp; Channel Policy: {current.label}
                  </h3>
                </div>
                <NotificationCategoryBadge category={current.category} priority={draftPriority} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] mb-1">
                    Default Priority
                  </div>
                  <SelectDropdown<NotificationPriority>
                    testId="admin-notif-priority-select"
                    ariaLabel="Select default notification priority"
                    size="sm"
                    value={draftPriority}
                    onChange={setDraftPriority}
                    options={PRIORITY_OPTIONS}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] mb-1 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Assigned Sound Cue</span>
                  </div>
                  <SelectDropdown<SoundCueKey>
                    testId="admin-notif-sound-select"
                    ariaLabel="Select default notification sound cue"
                    size="sm"
                    value={draftSound}
                    onChange={setDraftSound}
                    options={SOUND_OPTIONS}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] mb-1">
                    Assigned Lucide Icon
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${NOTIFICATION_CATEGORY_META[current.category].iconBoxClasses}`}
                    >
                      <NotificationIcon iconKey={draftIconKey} className="w-4 h-4" />
                    </span>
                    <SelectDropdown<NotificationIconKey>
                      testId="admin-notif-icon-select"
                      ariaLabel="Select category icon"
                      size="sm"
                      value={draftIconKey}
                      onChange={setDraftIconKey}
                      options={ICON_OPTIONS}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] mb-1">
                    Delivery Channels
                  </div>
                  <div className="flex flex-wrap items-center gap-2 min-h-[38px]">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#172B36] dark:text-[#E2ECEF] cursor-pointer px-2.5 py-1.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]">
                      <input
                        type="checkbox"
                        checked={draftChannels.includes('in_app')}
                        onChange={(e) => toggleChannel('in_app', e.target.checked)}
                        data-testid="admin-channel-in-app"
                      />
                      <span>In-App Inbox</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#172B36] dark:text-[#E2ECEF] cursor-pointer px-2.5 py-1.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]">
                      <input
                        type="checkbox"
                        checked={draftChannels.includes('web_push')}
                        onChange={(e) => toggleChannel('web_push', e.target.checked)}
                        data-testid="admin-channel-web-push"
                      />
                      <span>Web Push (Opt-In)</span>
                    </label>
                  </div>
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  Generic Template Title (Zero Clinical Copy Enforced)
                </span>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  data-testid="admin-notif-title-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  Generic Template Body
                </span>
                <textarea
                  rows={2}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  data-testid="admin-notif-body-input"
                  className="w-full p-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
                />
              </label>

              <ToggleSwitch
                label="Category delivery enabled"
                description="When disabled, notifications of this category are paused workspace-wide."
                checked={draftEnabled}
                onChange={setDraftEnabled}
                testId="admin-notif-enabled-toggle"
              />

              {validationError && (
                <div
                  role="alert"
                  data-testid="admin-template-guard-error"
                  className="rounded-xl bg-[#FCEDEA] dark:bg-[#5C1C18] border border-[#B64A42]/35 p-3 text-xs text-[#8C261F] dark:text-[#FECACA] flex items-start gap-2"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{validationError}</span>
                </div>
              )}

              {saveConfirmMsg && (
                <p
                  role="status"
                  data-testid="admin-template-save-status"
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
                >
                  {saveConfirmMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <StatusBadge status="security" label="Identifier Scanner Guarded" />
                <button
                  type="button"
                  onClick={handleSave}
                  data-testid="admin-save-notif-template-btn"
                  className="cq-press min-h-[40px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Template &amp; Policy</span>
                </button>
              </div>
            </div>
          )}

          {/* Quiet Hours Default Governance */}
          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <Clock className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Quiet Hours &amp; Privacy Guard Defaults
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3730A3] dark:text-[#C7D2FE] shrink-0">
                <Lock className="w-3 h-3" aria-hidden="true" />
                Zero-Clinical Filter Locked ON
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs space-y-1">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  Recommended Quiet Start
                </span>
                <input
                  type="time"
                  value={quietPolicy.defaultStartHHMM}
                  onChange={(e) =>
                    onUpdateQuietPolicy({
                      ...quietPolicy,
                      defaultStartHHMM: e.target.value || '22:00',
                    })
                  }
                  className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code text-xs"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  Recommended Quiet End
                </span>
                <input
                  type="time"
                  value={quietPolicy.defaultEndHHMM}
                  onChange={(e) =>
                    onUpdateQuietPolicy({
                      ...quietPolicy,
                      defaultEndHHMM: e.target.value || '07:00',
                    })
                  }
                  className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code text-xs"
                />
              </label>
            </div>

            <ToggleSwitch
              label="Allow learners to customize Quiet Hours and DND per device"
              checked={quietPolicy.allowUserOverride}
              onChange={(checked) =>
                onUpdateQuietPolicy({ ...quietPolicy, allowUserOverride: checked })
              }
            />
          </div>

          {/* Failed Delivery Diagnostics & Safe Retry */}
          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Delivery Diagnostics &amp; Failed Event Recovery
            </h3>
            <div className="space-y-2">
              {failedEvents.map((ev) => (
                <div
                  key={ev.id}
                  data-testid={`admin-failed-event-${ev.id}`}
                  className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <NotificationCategoryBadge category={ev.category} compact />
                      <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                        channel={ev.channel}
                      </span>
                      <StatusBadge
                        status={ev.status === 'retried' ? 'success' : 'warning'}
                        label={ev.status === 'retried' ? 'Retried' : 'Failed'}
                      />
                    </div>
                    <p className="text-[#526571] dark:text-[#A3B4BE] leading-snug">{ev.reason}</p>
                  </div>
                  {ev.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => onRetryFailedEvent(ev.id)}
                      data-testid={`admin-retry-event-${ev.id}`}
                      className="min-h-[34px] px-3 rounded-lg bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border border-[#C98A2B]/35 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Retry Delivery</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
          {/* Notification Governance Audit History */}
          <div
            data-testid="admin-notif-audit-history"
            className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Notification Audit History
              </h3>
              <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] tabular-nums shrink-0">
                {notifAuditTrail.length} recent events
              </span>
            </div>
            {notifAuditTrail.length === 0 ? (
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Updates to notification templates, channels, quiet hours, or retry actions append here with your RBAC audit reason.
              </p>
            ) : (
              <div className="space-y-1.5">
                {notifAuditTrail.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex-1 min-w-0">
                      <span className="font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                        {ev.action}
                      </span>{' '}
                      <span className="text-[#526571] dark:text-[#A3B4BE]">
                        on {ev.target} ({ev.environment}) — {ev.reason}
                      </span>
                    </div>
                    <StatusBadge
                      status={ev.outcome === 'allowed' ? 'success' : 'error'}
                      label={ev.outcome === 'allowed' ? 'Recorded' : 'Blocked'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
