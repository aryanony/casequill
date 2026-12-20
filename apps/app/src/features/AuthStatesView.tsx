import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';

export interface AuthStateSpec {
  id: string;
  label: string;
  title: string;
  summary: string;
  nextStep: string;
  tone: 'neutral' | 'teal' | 'amber' | 'danger';
}

export const AUTH_STATE_SPECS: ReadonlyArray<AuthStateSpec> = [
  {
    id: 'welcome',
    label: 'Welcome',
    title: 'Welcome to CaseQuill Local-First Workspace',
    summary:
      'Start practicing with synthetic Medicine cases immediately, or connect an account once live staging authentication is provisioned.',
    nextStep: 'Continue Locally Offline (Active Now)',
    tone: 'teal',
  },
  {
    id: 'signin',
    label: 'Sign In',
    title: 'Sign in with Magic Link or Google (Staging Gate)',
    summary:
      'Cloud sync authentication uses passwordless email magic links or Google OAuth via Supabase Auth. Live credentials are pending staging provisioning.',
    nextStep: 'Await Staging Auth Provisioning',
    tone: 'neutral',
  },
  {
    id: 'google',
    label: 'Google OAuth',
    title: 'Continue with Google Account',
    summary:
      'OAuth sign-in exchanges a PKCE code for an owner-scoped session. Zero Google Workspace data or Drive files are accessed.',
    nextStep: 'PKCE Redirect Ready for Staging',
    tone: 'teal',
  },
  {
    id: 'magic_link',
    label: 'Magic Link',
    title: 'Email Magic Link Sign-In',
    summary:
      'Enter your institutional or personal email to receive a single-use, time-limited sign-in link (no password stored).',
    nextStep: 'Send One-Time Link (Staging)',
    tone: 'teal',
  },
  {
    id: 'link_sent',
    label: 'Link Sent',
    title: 'Check your inbox for your sign-in link',
    summary:
      'For security, magic links expire after 15 minutes and work only once. Keep this tab open or open the link in the same browser.',
    nextStep: 'Resend Link after 60s cooldown',
    tone: 'teal',
  },
  {
    id: 'link_expired',
    label: 'Link Expired',
    title: 'This sign-in link has expired',
    summary:
      'One-time magic links expire automatically to protect your account. Request a fresh link — your local drafts are untouched.',
    nextStep: 'Request Fresh Magic Link',
    tone: 'amber',
  },
  {
    id: 'invalid_link',
    label: 'Invalid Link',
    title: 'That sign-in link was already used or malformed',
    summary:
      'Email security scanners sometimes pre-click links. Request a new magic link or switch to Google sign-in.',
    nextStep: 'Return to Sign In',
    tone: 'amber',
  },
  {
    id: 'auth_failed',
    label: 'Auth Failed',
    title: 'We could not complete sign-in right now',
    summary:
      'Authentication failed due to a cancelled OAuth flow or temporary network error. Local offline drafting remains available.',
    nextStep: 'Retry Sign In or Continue Offline',
    tone: 'danger',
  },
  {
    id: 'oauth_callback',
    label: 'OAuth Callback',
    title: 'Verifying secure sign-in callback…',
    summary:
      'Validating PKCE state parameter and establishing owner-scoped RLS session token without exposing secrets in the URL.',
    nextStep: 'Redirects automatically to /app/today',
    tone: 'neutral',
  },
  {
    id: 'session_expired',
    label: 'Session Expired',
    title: 'Your cloud session expired — local drafts are safe',
    summary:
      'Re-authenticate to resume syncing queued changes. CaseQuill never wipes unsynced IndexedDB drafts on token expiry.',
    nextStep: 'Refresh Session',
    tone: 'amber',
  },
  {
    id: 'eligibility_d02',
    label: 'Eligibility (D-02)',
    title: 'Eligibility Verification Pending (Decision D-02)',
    summary:
      'Adult medical student/intern eligibility rules and age-verification consent language are pending qualified Indian legal review under Decision D-02.',
    nextStep: 'Review Draft Terms & Wait for Legal Sign-Off',
    tone: 'amber',
  },
  {
    id: 'logout_unsynced',
    label: 'Logout Warning',
    title: 'Unsynced local drafts detected before sign-out',
    summary:
      'You have local drafts not yet synced to cloud storage. Export a JSON backup first, or confirm whether to clear this shared device.',
    nextStep: 'Export JSON Backup Before Signing Out',
    tone: 'danger',
  },
  {
    id: 'account_deletion',
    label: 'Account Deletion',
    title: 'Delete Account & Erasure Request',
    summary:
      'Permanent deletion removes cloud cases, sync history, and profile records under owner RLS after explicit confirmation and optional JSON export.',
    nextStep: 'Download Archive → Confirm Permanent Erasure',
    tone: 'danger',
  },
];

export interface AuthStatesViewProps {
  pendingSyncCount: number;
  onDownloadLocalBackup: () => void;
}

export const AuthStatesView: React.FC<AuthStatesViewProps> = ({
  pendingSyncCount,
  onDownloadLocalBackup,
}) => {
  const [selectedId, setSelectedId] = useState<string>('welcome');
  const active = AUTH_STATE_SPECS.find((s) => s.id === selectedId) ?? AUTH_STATE_SPECS[0];

  const toneStyle =
    active.tone === 'danger'
      ? 'border-[#B64A42]/35 bg-[#FCEDEA]/60 dark:bg-[#7A2822]/30 text-[#7A2822] dark:text-[#FCEDEA]'
      : active.tone === 'amber'
        ? 'border-[#C98A2B]/40 bg-[#FFF4DF]/70 dark:bg-[#5C3804]/30 text-[#6B4208] dark:text-[#FFF4DF]'
        : active.tone === 'teal'
          ? 'border-[#0F6B66]/30 bg-[#E6F3F1]/70 dark:bg-[#084E4A]/30 text-[#084E4A] dark:text-[#D2F2EE]'
          : 'border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF]';

  const Icon =
    active.id === 'logout_unsynced'
      ? LogOut
      : active.id === 'account_deletion'
        ? Trash2
        : active.id === 'magic_link' || active.id === 'link_sent'
          ? Mail
          : active.id === 'eligibility_d02'
            ? UserCheck
            : active.tone === 'danger'
              ? ShieldAlert
              : active.tone === 'amber'
                ? AlertTriangle
                : active.tone === 'teal'
                  ? CheckCircle2
                  : KeyRound;

  return (
    <section
      data-testid="auth-states-panel"
      className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Authentication, Session &amp; Recovery States ({AUTH_STATE_SPECS.length})
          </h3>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Inspect all cloud sign-in, OAuth, magic-link, D-02 eligibility, and unsynced sign-out
            safeguards prepared for staging Supabase integration.
          </p>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-[#FFF4DF] text-[#6B4208]">
          Staging Auth Pending
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {AUTH_STATE_SPECS.map((spec) => (
          <button
            key={spec.id}
            type="button"
            onClick={() => setSelectedId(spec.id)}
            data-testid={`auth-state-btn-${spec.id}`}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              selectedId === spec.id
                ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:border-[#0F6B66]'
            }`}
          >
            {spec.label}
          </button>
        ))}
      </div>

      <div className={`rounded-2xl border p-4 space-y-2.5 ${toneStyle}`}>
        <div className="flex items-start gap-2.5">
          <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-headline text-sm sm:text-base font-bold">{active.title}</div>
            <p className="text-xs sm:text-sm leading-relaxed opacity-90">{active.summary}</p>
            {active.id === 'logout_unsynced' && (
              <p className="text-xs font-bold pt-1">
                Current unsynced local operations in queue: {pendingSyncCount}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/15 text-xs">
          <span className="font-semibold">Recovery Path: {active.nextStep}</span>
          {(active.id === 'logout_unsynced' || active.id === 'account_deletion') && (
            <button
              type="button"
              onClick={onDownloadLocalBackup}
              className="px-3 py-1.5 rounded-lg bg-[#0F6B66] text-white font-semibold"
            >
              Download JSON Backup Now
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
