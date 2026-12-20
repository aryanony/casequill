import React, { useEffect, useState } from 'react';
import { CaseQuillBrandMark } from '@casequill/ui';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  LogOut,
  Mail,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import {
  getStagingAuthConfig,
  signInWithEmailMagicLink,
  signInWithEmailPassword,
  signInWithGoogleOAuth,
  signOutAndRevokeSession,
  signUpWithEmailPassword,
  type AuthSessionSummary,
} from '../lib/supabase-client.ts';

export interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  session: AuthSessionSummary | null;
  onSessionChange?: (next: AuthSessionSummary | null) => void;
  onOpenPlans?: () => void;
  onNotify?: (message: string) => void;
}

/**
 * Accessible, theme-aware Sign In / Cloud Account Modal.
 * Always displays Google OAuth and Email Magic Link clearly.
 * Enforces real Supabase Auth (zero fake auth bypass) and surfaces clear
 * setup guidance when staging/production Supabase env vars are not yet connected.
 */
export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  onClose,
  session,
  onSessionChange,
  onOpenPlans,
  onNotify,
}) => {
  const stagingConfig = getStagingAuthConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'magic' | 'password' | 'signup'>('magic');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'warn' | 'ok'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isAuthReady = !stagingConfig.reasonIfBlocked;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setFeedback(null);
    if (!isAuthReady) {
      setFeedback({
        tone: 'warn',
        text:
          stagingConfig.reasonIfBlocked ??
          'Connect Supabase environment variables to activate Google Sign-In.',
      });
      setBusy(false);
      return;
    }
    const { error } = await signInWithGoogleOAuth();
    setBusy(false);
    if (error) {
      setFeedback({ tone: 'warn', text: error });
    } else {
      setFeedback({ tone: 'ok', text: 'Redirecting to Google secure sign-in…' });
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setFeedback({ tone: 'warn', text: 'Please enter a valid email address first.' });
      return;
    }
    if ((authMode === 'password' || authMode === 'signup') && password.length < (authMode === 'signup' ? 10 : 1)) {
      setFeedback({
        tone: 'warn',
        text:
          authMode === 'signup'
            ? 'Use a password with at least 10 characters.'
            : 'Please enter your password.',
      });
      return;
    }
    setBusy(true);
    setFeedback(null);
    if (!isAuthReady) {
      setFeedback({
        tone: 'warn',
        text:
          stagingConfig.reasonIfBlocked ??
          'Connect Supabase environment variables to activate email login.',
      });
      setBusy(false);
      return;
    }
    if (authMode === 'magic') {
      const { error } = await signInWithEmailMagicLink(trimmed);
      setBusy(false);
      if (error) {
        setFeedback({ tone: 'warn', text: error });
      } else {
        setFeedback({
          tone: 'ok',
          text: 'Check your inbox for a single-use CaseQuill sign-in link.',
        });
        onNotify?.('Magic link sent — check your inbox.');
      }
      return;
    }
    if (authMode === 'password') {
      const { error } = await signInWithEmailPassword(trimmed, password);
      setBusy(false);
      if (error) {
        setFeedback({ tone: 'warn', text: error });
      } else {
        setFeedback({ tone: 'ok', text: 'Signed in successfully.' });
        onNotify?.('Signed in to CaseQuill');
        onClose();
      }
      return;
    }
    const { error, requiresEmailVerification } = await signUpWithEmailPassword(trimmed, password);
    setBusy(false);
    if (error) {
      setFeedback({ tone: 'warn', text: error });
    } else if (requiresEmailVerification) {
      setFeedback({
        tone: 'ok',
        text: 'Account created! Check your inbox to verify your email before signing in.',
      });
    } else {
      setFeedback({ tone: 'ok', text: 'Account created and signed in.' });
      onClose();
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setFeedback(null);
    const { error } = await signOutAndRevokeSession('local');
    setBusy(false);
    if (error) {
      setFeedback({ tone: 'warn', text: error });
    } else {
      onSessionChange?.(null);
      setFeedback({ tone: 'ok', text: 'Signed out cleanly. Local drafts remain safe.' });
      onNotify?.('Signed out cleanly');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cq-signin-modal-title"
      data-testid="signin-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#172B36]/55 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="cq-glass-surface cq-pop-enter w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl p-5 sm:p-6 space-y-5 safe-pb">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CaseQuillBrandMark variant="mark" size="sm" decorative />
            <div className="min-w-0">
              <h2
                id="cq-signin-modal-title"
                className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] leading-tight"
              >
                {session ? 'Your Cloud Account' : 'Sign in to CaseQuill'}
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Sync notes across devices, backups &amp; paid plans
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            data-testid="signin-modal-close"
            className="cq-press min-h-[36px] min-w-[36px] rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Session View */}
        {session ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#E6F3F1] dark:bg-[#084E4A]/45 border border-[#0F6B66]/35 dark:border-[#72C8C0]/35 p-4 flex items-center gap-3">
              <CheckCircle2
                className="w-5 h-5 text-[#0F6B66] dark:text-[#5EEAD4] shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#084E4A] dark:text-[#D2F2EE]">
                  Signed in securely
                </div>
                <div className="font-mono-code text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                  {session.emailMasked}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {onOpenPlans && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPlans();
                  }}
                  className="cq-press flex-1 min-h-[44px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold cursor-pointer"
                >
                  View Plans &amp; Quota
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignOut()}
                data-testid="signin-modal-signout-btn"
                className="cq-press flex-1 min-h-[44px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Environment setup notice if Supabase is not connected yet */}
            {!isAuthReady && (
              <div
                data-testid="signin-modal-setup-notice"
                className="rounded-2xl bg-[#FFF4DF] dark:bg-[#5C3804]/45 border border-[#C98A2B]/45 p-3.5 flex items-start gap-2.5 text-xs text-[#6B4208] dark:text-[#FFF4DF]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold">Cloud login ready to connect</div>
                  <p>
                    Add <span className="font-mono-code font-semibold">VITE_SUPABASE_URL</span>,{' '}
                    <span className="font-mono-code font-semibold">VITE_SUPABASE_ANON_KEY</span>, and{' '}
                    <span className="font-mono-code font-semibold">
                      VITE_PERSONALIZED_AUTH_ENABLED=true
                    </span>{' '}
                    in your deployment settings to activate live sign-in. Until then, offline local
                    study works immediately with zero login needed.
                  </p>
                </div>
              </div>
            )}

            {/* Google OAuth Primary Sign In */}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              data-testid="signin-modal-google-btn"
              className="cq-press w-full min-h-[46px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-sm cursor-pointer disabled:opacity-65"
            >
              <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#526571] dark:text-[#A3B4BE]">
              <span className="flex-1 h-px bg-[#DFE7E7] dark:bg-[#263B46]" />
              <span>or continue with email</span>
              <span className="flex-1 h-px bg-[#DFE7E7] dark:bg-[#263B46]" />
            </div>

            {/* Auth Method Switcher */}
            <div
              role="tablist"
              aria-label="Email sign in method"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46]"
            >
              {(
                [
                  ['magic', 'Magic Link'],
                  ['password', 'Password'],
                  ['signup', 'Create Account'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={authMode === mode}
                  onClick={() => {
                    setAuthMode(mode);
                    setFeedback(null);
                  }}
                  className={`min-h-[34px] px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    authMode === mode
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734]'
                      : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Email Sign-In / Sign-Up Form */}
            <form onSubmit={(e) => void handleEmailAuthSubmit(e)} className="space-y-2.5">
              <div>
                <label
                  htmlFor="cq-signin-modal-email"
                  className="block text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] mb-1"
                >
                  College or personal email
                </label>
                <input
                  id="cq-signin-modal-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@medicalcollege.edu.in"
                  autoComplete="email"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm text-[#172B36] dark:text-[#E2ECEF]"
                />
              </div>
              {authMode !== 'magic' && (
                <div>
                  <label
                    htmlFor="cq-signin-modal-password"
                    className="block text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] mb-1"
                  >
                    Password {authMode === 'signup' ? '(min 10 characters)' : ''}
                  </label>
                  <input
                    id="cq-signin-modal-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'signup' ? 'Create a strong password' : 'Enter your password'}
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm text-[#172B36] dark:text-[#E2ECEF]"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                data-testid="signin-modal-magic-btn"
                className="cq-press w-full min-h-[44px] px-4 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] bg-white dark:bg-[#112028] text-sm font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/40 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65"
              >
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {authMode === 'magic'
                    ? 'Send Sign-In Link'
                    : authMode === 'password'
                      ? 'Sign In with Email'
                      : 'Create Free Account'}
                </span>
              </button>
            </form>

            {feedback && (
              <p
                role="status"
                data-testid="signin-modal-feedback"
                className={`rounded-xl px-3 py-2 text-xs font-medium leading-relaxed border ${
                  feedback.tone === 'ok'
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66]/35 text-[#084E4A] dark:text-[#D2F2EE]'
                    : 'bg-[#FFF4DF] dark:bg-[#5C3804]/45 border-[#C98A2B]/40 text-[#6B4208] dark:text-[#FFF4DF]'
                }`}
              >
                {feedback.text}
              </p>
            )}

            {/* Trust footer + offline continue */}
            <div className="pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] flex flex-col gap-2.5">
              <div className="flex items-start gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug">
                <ShieldCheck className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Passwordless Supabase PKCE auth. Never accesses Google Drive, Gmail, or patient
                  records.
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cq-press w-full min-h-[40px] px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <WifiOff className="w-3.5 h-3.5 text-[#526571] dark:text-[#A3B4BE]" aria-hidden="true" />
                <span>Continue Offline (No Login Needed)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
