import React, { useState } from 'react';
import { CaseQuillBrandMark, CaseQuillIllustration } from '@casequill/ui';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  CloudOff,
  FileWarning,
  HardDrive,
  Lock,
  RefreshCw,
  ServerCrash,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';

export type SystemHttpErrorCode =
  | '400'
  | '401'
  | '403'
  | '404'
  | '408'
  | '409'
  | '413'
  | '429'
  | '500'
  | '502'
  | '503'
  | 'maintenance';

export interface SystemErrorDefinition {
  code: SystemHttpErrorCode;
  statusLabel: string;
  title: string;
  description: string;
  safetyNote: string;
  primaryAction: string;
  secondaryAction: string;
  severity: 'info' | 'warning' | 'danger';
}

export const SYSTEM_HTTP_ERRORS: ReadonlyArray<SystemErrorDefinition> = [
  {
    code: '400',
    statusLabel: 'HTTP 400 · Bad Request',
    title: 'That request could not be understood',
    description:
      'One or more fields did not match the expected clinical schema. Review highlighted values and try again.',
    safetyNote: 'Your unsaved local edits remain intact in your browser.',
    primaryAction: 'Review Form & Retry',
    secondaryAction: 'Return to Workspace',
    severity: 'warning',
  },
  {
    code: '401',
    statusLabel: 'HTTP 401 · Authentication Required',
    title: 'Your session needs to be refreshed',
    description:
      'Sign in again to sync with the server. Local offline drafts stay protected on this device.',
    safetyNote: 'Zero unsynced drafts are deleted when a session expires.',
    primaryAction: 'Sign In Again',
    secondaryAction: 'Continue Offline Locally',
    severity: 'warning',
  },
  {
    code: '403',
    statusLabel: 'HTTP 403 · Access Restricted',
    title: 'You do not have permission to view this surface',
    description:
      'This area is restricted by ownership rules or role-based access control. Private clinical cases are isolated per owner.',
    safetyNote: 'Access boundary enforced — no unauthorized records were returned.',
    primaryAction: 'Return to Clinical Workspace',
    secondaryAction: 'Open Help & Knowledge Hub',
    severity: 'danger',
  },
  {
    code: '404',
    statusLabel: 'HTTP 404 · Page or Resource Not Found',
    title: 'We could not find that page or case route',
    description:
      'The link may be outdated, misspelled, or belong to a local draft saved on a different device.',
    safetyNote: 'No local drafts were modified.',
    primaryAction: 'Go to Clinical Workspace',
    secondaryAction: 'Browse Visual Master Sitemap',
    severity: 'info',
  },
  {
    code: '408',
    statusLabel: 'HTTP 408 · Request Timeout',
    title: 'The hospital network took too long to respond',
    description:
      'Your change is safely stored locally in IndexedDB and queued for automatic retry when signal returns.',
    safetyNote: 'Offline-first safety: keep documenting without waiting.',
    primaryAction: 'Retry Connection',
    secondaryAction: 'Keep Working Offline',
    severity: 'warning',
  },
  {
    code: '409',
    statusLabel: 'HTTP 409 · Sync Version Conflict',
    title: 'This case was edited on another device',
    description:
      'To protect your ward notes from silent overwrite, CaseQuill preserved both versions and saved a separate conflict copy.',
    safetyNote: 'Zero silent overwrite — review both copies explicitly.',
    primaryAction: 'Inspect Conflict Copy',
    secondaryAction: 'Keep Both Copies Safely',
    severity: 'warning',
  },
  {
    code: '413',
    statusLabel: 'HTTP 413 · Payload Too Large',
    title: 'That upload or export exceeded the safe size limit',
    description:
      'CaseQuill enforces strict text-first payload limits so wards on slow networks stay responsive.',
    safetyNote: 'Remove oversized pasted blocks or split into separate cases.',
    primaryAction: 'Trim Content & Retry',
    secondaryAction: 'Download Local JSON Backup',
    severity: 'warning',
  },
  {
    code: '429',
    statusLabel: 'HTTP 429 · Too Many Requests',
    title: 'Rate limit reached — please pause briefly',
    description:
      'Too many requests were sent in a short window. Wait a few seconds before retrying sync.',
    safetyNote: 'Local editing continues immediately with zero interruption.',
    primaryAction: 'Wait & Retry Sync',
    secondaryAction: 'Continue Offline',
    severity: 'warning',
  },
  {
    code: '500',
    statusLabel: 'HTTP 500 · Unexpected Server Error',
    title: 'Something went wrong on our server',
    description:
      'The request could not be completed right now. Internal diagnostics are logged privately without exposing raw traces.',
    safetyNote: 'Your local browser drafts are unaffected and remain exportable.',
    primaryAction: 'Retry Action',
    secondaryAction: 'Download Local Backup',
    severity: 'danger',
  },
  {
    code: '502',
    statusLabel: 'HTTP 502 · Upstream Gateway Error',
    title: 'The sync gateway is temporarily unreachable',
    description:
      'An upstream service returned an invalid response. Your local workspace remains fully operational.',
    safetyNote: 'Queued changes will replay idempotently once service stabilizes.',
    primaryAction: 'Check System Status',
    secondaryAction: 'Continue Local Mode',
    severity: 'danger',
  },
  {
    code: '503',
    statusLabel: 'HTTP 503 · Service Unavailable',
    title: 'Cloud sync is temporarily paused or overloaded',
    description:
      'You can keep capturing, reviewing readiness, and printing locally while cloud connectivity recovers.',
    safetyNote: 'Zero clinical work blocked by temporary cloud downtime.',
    primaryAction: 'Retry Later',
    secondaryAction: 'Open Local Cases',
    severity: 'warning',
  },
  {
    code: 'maintenance',
    statusLabel: 'Scheduled Maintenance · Read/Local Mode',
    title: 'Scheduled maintenance is in progress',
    description:
      'Cloud sync and admin writes are briefly paused during upgrades. Your local offline PWA workspace stays available.',
    safetyNote: 'Do not clear browser data during maintenance if you have unsynced drafts.',
    primaryAction: 'View System Status',
    secondaryAction: 'Use Offline Workspace',
    severity: 'info',
  },
];

export interface SystemStateCardProps {
  error: SystemErrorDefinition;
  requestedPath?: string;
  onPrimaryAction: () => void;
  onSecondaryAction?: () => void;
}

export const SystemStateCard: React.FC<SystemStateCardProps> = ({
  error,
  requestedPath,
  onPrimaryAction,
  onSecondaryAction,
}) => {
  const toneClasses =
    error.severity === 'danger'
      ? 'border-[#B64A42]/35 bg-[#FCEDEA]/60 dark:bg-[#7A2822]/25 text-[#7A2822] dark:text-[#FCEDEA]'
      : error.severity === 'warning'
        ? 'border-[#C98A2B]/40 bg-[#FFF4DF]/70 dark:bg-[#5C3804]/30 text-[#6B4208] dark:text-[#FFF4DF]'
        : 'border-[#0F6B66]/30 bg-[#E6F3F1]/70 dark:bg-[#084E4A]/30 text-[#084E4A] dark:text-[#D2F2EE]';

  const Icon =
    error.code === '401' || error.code === '403'
      ? Lock
      : error.code === '408' || error.code === '429'
        ? Clock
        : error.code === '409'
          ? FileWarning
          : error.code === 'maintenance'
            ? Wrench
            : error.code === '500' || error.code === '502' || error.code === '503'
              ? ServerCrash
              : AlertTriangle;

  return (
    <section
      role="alert"
      data-testid={`system-state-${error.code}`}
      className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 space-y-5 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${toneClasses}`}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 flex-1 min-w-0 max-w-prose">
            <div className="font-mono-code text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              {error.statusLabel}
            </div>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {error.title}
            </h2>
            <p className="text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              {error.description}
            </p>
            {requestedPath && (
              <div className="font-mono-code text-xs text-[#526571] dark:text-[#A3B4BE] pt-1">
                Requested page: <strong>{requestedPath}</strong>
              </div>
            )}
          </div>
        </div>
        <CaseQuillIllustration
          name={error.code === '409' ? 'sync-notes' : 'error-recovery'}
          className="hidden sm:block w-28 h-20 shrink-0"
        />
      </div>

      <div className={`rounded-xl border px-4 py-3 text-xs font-medium ${toneClasses}`}>
        {error.safetyNote}
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs sm:text-sm font-semibold"
        >
          {error.primaryAction}
        </button>
        {onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="min-h-[42px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs sm:text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]"
          >
            {error.secondaryAction}
          </button>
        )}
      </div>
    </section>
  );
};

export interface SystemStatesShowcaseAppProps {
  initialCode?: SystemHttpErrorCode;
  requestedPath?: string;
  onReturnToApp: () => void;
  onOpenPublicSite: (path?: string) => void;
  onOpenKnowledgeHub: () => void;
}

export const SystemStatesShowcaseApp: React.FC<SystemStatesShowcaseAppProps> = ({
  initialCode = '404',
  requestedPath,
  onReturnToApp,
  onOpenPublicSite,
  onOpenKnowledgeHub,
}) => {
  const [selectedCode, setSelectedCode] = useState<SystemHttpErrorCode>(initialCode);
  const [destructiveConfirmOpen, setDestructiveConfirmOpen] = useState(false);

  const selectedError =
    SYSTEM_HTTP_ERRORS.find((e) => e.code === selectedCode) ?? SYSTEM_HTTP_ERRORS[3];

  return (
    <div
      data-testid="system-states-surface"
      className="min-h-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF]"
    >
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#112028]/95 border-b border-[#DFE7E7] dark:border-[#263B46]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={onReturnToApp}
              className="min-h-[36px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Workspace</span>
            </button>
            <CaseQuillBrandMark variant="mark" size="xs" decorative />
            <h1 className="font-headline font-bold text-sm sm:text-base truncate">
              System, Error &amp; Recovery States Library
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenPublicSite('/sitemap')}
              className="min-h-[36px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold"
            >
              Sitemap
            </button>
            <button
              type="button"
              onClick={onOpenKnowledgeHub}
              className="min-h-[36px] px-3 rounded-xl bg-[#0F6B66] text-white text-xs font-semibold"
            >
              /docs
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Live Preview of Selected Global HTTP Error State */}
        <SystemStateCard
          error={selectedError}
          requestedPath={requestedPath}
          onPrimaryAction={onReturnToApp}
          onSecondaryAction={() => onOpenPublicSite('/sitemap')}
        />

        {/* All 12 Global HTTP Error State Selector */}
        <section className="space-y-3">
          <h2 className="font-headline text-lg font-bold">
            All 12 Global HTTP &amp; Maintenance Error States
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {SYSTEM_HTTP_ERRORS.map((err) => (
              <button
                key={err.code}
                type="button"
                onClick={() => setSelectedCode(err.code)}
                data-testid={`select-http-${err.code}`}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  selectedCode === err.code
                    ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
                }`}
              >
                <div className="font-mono-code text-xs font-bold uppercase">
                  {err.code === 'maintenance' ? 'MAINT' : `HTTP ${err.code}`}
                </div>
                <div className="text-xs opacity-90 line-clamp-1 mt-0.5">{err.title}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Application, Offline, Sync, Storage & Destructive State Cards */}
        <section className="space-y-3">
          <h2 className="font-headline text-lg font-bold">
            Application, Offline, Storage &amp; Destructive Action States
          </h2>
          <div className="grid md:grid-cols-2 gap-4 items-stretch">
            {[
              {
                Icon: CloudOff,
                title: 'Offline Ward Mode (Active)',
                body: 'No cellular or hospital Wi-Fi signal detected. Edits save locally to Dexie IndexedDB and queue safely.',
              },
              {
                Icon: RefreshCw,
                title: 'Sync Queue Replay & Retry',
                body: 'Pending operations carry idempotency keys so flaky hospital corridors never create duplicate cases.',
              },
              {
                Icon: HardDrive,
                title: 'Storage Quota Warning',
                body: 'Browser storage nearing capacity or restricted in private browsing. Export JSON backup before clearing.',
              },
              {
                Icon: ShieldAlert,
                title: 'De-Identification Block Gate',
                body: 'Potential patient identifier detected prior to export or copy. User must redact or confirm explicitly.',
              },
            ].map(({ Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex items-start gap-3 h-full shadow-xs"
              >
                <Icon className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="font-headline text-sm font-bold">{title}</div>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#B64A42]/35 p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="flex-1 min-w-[240px] space-y-1">
              <div className="font-headline text-sm font-bold text-[#7A2822] dark:text-[#FCEDEA] flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Destructive Confirmation Pattern</span>
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                Sensitive deletions and shared-device wipes always require calm explicit confirmation and offer JSON backup first.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDestructiveConfirmOpen((v) => !v)}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#B64A42]/40 text-xs font-semibold text-[#7A2822] dark:text-[#FCEDEA] shrink-0"
            >
              {destructiveConfirmOpen ? 'Close Preview' : 'Preview Confirmation Pattern'}
            </button>
          </div>

          {destructiveConfirmOpen && (
            <div
              role="dialog"
              aria-label="Destructive confirmation pattern preview"
              className="rounded-2xl bg-[#FCEDEA] dark:bg-[#7A2822]/40 border border-[#B64A42]/40 p-5 space-y-3"
            >
              <div className="text-sm font-bold text-[#7A2822] dark:text-[#FCEDEA]">
                Confirm permanent removal of local draft?
              </div>
              <p className="text-xs text-[#7A2822] dark:text-[#FCEDEA]">
                This action cannot be undone once cleared from IndexedDB. Download a JSON backup
                first if you want to keep a copy.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDestructiveConfirmOpen(false)}
                  className="min-h-[36px] px-3.5 rounded-lg bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
                >
                  Cancel (Keep Draft Safe)
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
