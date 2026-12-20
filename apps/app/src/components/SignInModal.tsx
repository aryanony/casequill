import React, { useEffect, useMemo, useState } from 'react';
import { CaseQuillBrandMark, SelectDropdown } from '@casequill/ui';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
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

const COURSE_OPTIONS = [
  { value: 'MBBS', label: 'MBBS' },
  { value: 'MD / MS', label: 'MD / MS' },
  { value: 'BDS', label: 'BDS' },
  { value: 'BAMS / BHMS', label: 'BAMS / BHMS' },
  { value: 'BSc Nursing', label: 'BSc Nursing' },
  { value: 'Pharm.D', label: 'Pharm.D' },
  { value: 'Other', label: 'Other Health Course' },
];

const SESSION_YEAR_OPTIONS = [
  { value: '1st Year', label: '1st Year' },
  { value: '2nd Year', label: '2nd Year' },
  { value: '3rd Year (Part 1)', label: '3rd Year (Part 1)' },
  { value: 'Final Year (Part 2)', label: 'Final Year (Part 2)' },
  { value: 'CRRI / Intern', label: 'CRRI / Intern' },
  { value: 'Resident / PG', label: 'Resident / PG' },
  { value: 'Graduate / Alumni', label: 'Graduate / Alumni' },
];

function computePasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-transparent' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d|[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-[#B64A42]' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-[#C98A2B]' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-[#23856D]' };
  return { score: 4, label: 'Strong', color: 'bg-[#0F6B66]' };
}

/**
 * Compact, attractive, theme-aware Sign In & Account Creation Modal.
 * Features show/hide password eye toggle, paired 2-column compact signup fields
 * (Name, Phone, Email, College, City, Course, Session/Year, Password),
 * themed SelectDropdown pickers, and real Supabase Auth wiring.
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
  const [authMode, setAuthMode] = useState<'magic' | 'password' | 'signup'>('magic');

  // Shared credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Compact learner profile fields (Create Account only)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [college, setCollege] = useState('');
  const [course, setCourse] = useState('MBBS');
  const [sessionYear, setSessionYear] = useState('Final Year (Part 2)');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'warn' | 'ok'; text: string } | null>(
    null,
  );

  const pwStrength = useMemo(() => computePasswordStrength(password), [password]);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setShowPassword(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isAuthReady = !stagingConfig.reasonIfBlocked;
  const isSignup = authMode === 'signup';

  const inputBaseClass =
    'w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#7B8D98] dark:placeholder:text-[#6E8591] focus:border-[#0F6B66] dark:focus:border-[#5EEAD4] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/18 dark:focus:ring-[#5EEAD4]/20 transition-all';

  const iconClass =
    'w-4 h-4 text-[#6B7E89] dark:text-[#7D95A2] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2';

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
    const trimmedEmail = email.trim();

    if (isSignup) {
      if (fullName.trim().length < 2) {
        setFeedback({ tone: 'warn', text: 'Please enter your full name.' });
        return;
      }
      const phoneDigits = phone.replace(/\D/g, '');
      if (phoneDigits.length < 10) {
        setFeedback({ tone: 'warn', text: 'Enter a valid phone number (at least 10 digits).' });
        return;
      }
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setFeedback({ tone: 'warn', text: 'Please enter a valid email address.' });
        return;
      }
      if (college.trim().length < 2) {
        setFeedback({ tone: 'warn', text: 'Please enter your college or institution name.' });
        return;
      }
      if (city.trim().length < 2) {
        setFeedback({ tone: 'warn', text: 'Please enter your city.' });
        return;
      }
      if (!course || !sessionYear) {
        setFeedback({ tone: 'warn', text: 'Please select your course and session/year.' });
        return;
      }
      if (password.length < 10) {
        setFeedback({ tone: 'warn', text: 'Use a password with at least 10 characters.' });
        return;
      }
    } else {
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setFeedback({ tone: 'warn', text: 'Please enter a valid email address first.' });
        return;
      }
      if (authMode === 'password' && !password) {
        setFeedback({ tone: 'warn', text: 'Please enter your password.' });
        return;
      }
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
      const { error } = await signInWithEmailMagicLink(trimmedEmail);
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
      const { error } = await signInWithEmailPassword(trimmedEmail, password);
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

    const { error, requiresEmailVerification } = await signUpWithEmailPassword(
      trimmedEmail,
      password,
      undefined,
      {
        fullName,
        phone,
        city,
        college,
        course,
        sessionYear,
      },
    );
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
      onNotify?.('Welcome to CaseQuill!');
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
      <div
        className={`cq-glass-surface cq-pop-enter w-full max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl p-4 sm:p-5 space-y-3.5 safe-pb transition-[max-width] duration-200 ${
          isSignup ? 'sm:max-w-[520px]' : 'sm:max-w-[420px]'
        }`}
      >
        {/* Compact Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CaseQuillBrandMark variant="mark" size="sm" decorative />
            <div className="min-w-0">
              <h2
                id="cq-signin-modal-title"
                className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] leading-tight"
              >
                {session
                  ? 'Your Cloud Account'
                  : isSignup
                    ? 'Create your study account'
                    : 'Sign in to CaseQuill'}
              </h2>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5 truncate">
                {isSignup
                  ? 'One quick setup for cloud sync, backups & plans'
                  : 'Sync notes across devices, backups & paid plans'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            data-testid="signin-modal-close"
            className="cq-press min-h-[34px] min-w-[34px] rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] inline-flex items-center justify-center shrink-0 cursor-pointer"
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
                  className="cq-press flex-1 min-h-[42px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold cursor-pointer"
                >
                  View Plans &amp; Quota
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignOut()}
                data-testid="signin-modal-signout-btn"
                className="cq-press flex-1 min-h-[42px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Compact env setup notice (one sleek strip when not configured) */}
            {!isAuthReady && (
              <div
                data-testid="signin-modal-setup-notice"
                className="rounded-xl bg-[#FFF4DF] dark:bg-[#5C3804]/45 border border-[#C98A2B]/40 px-3 py-2 flex items-start gap-2 text-[11px] text-[#6B4208] dark:text-[#FFF4DF] leading-snug"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Cloud login ready to connect:</strong> add{' '}
                  <span className="font-mono-code font-semibold">VITE_SUPABASE_URL</span>,{' '}
                  <span className="font-mono-code font-semibold">VITE_SUPABASE_ANON_KEY</span> &amp;{' '}
                  <span className="font-mono-code font-semibold">
                    VITE_PERSONALIZED_AUTH_ENABLED=true
                  </span>{' '}
                  in deployment settings. Offline mode works right away.
                </span>
              </div>
            )}

            {/* Auth Method Switcher */}
            <div
              role="tablist"
              aria-label="Account access method"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46]"
            >
              {(
                [
                  ['magic', 'Magic Link'],
                  ['password', 'Login'],
                  ['signup', 'Sign Up'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  data-testid={`auth-tab-${mode}`}
                  aria-selected={authMode === mode}
                  onClick={() => {
                    setAuthMode(mode);
                    setFeedback(null);
                  }}
                  className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    authMode === mode
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] shadow-xs'
                      : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Primary Form */}
            <form onSubmit={(e) => void handleEmailAuthSubmit(e)} className="space-y-2.5">
              {isSignup ? (
                <>
                  {/* Row 1: Full Name + Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="cq-signup-name" className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className={iconClass} aria-hidden="true" />
                        <input
                          id="cq-signup-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Dr. / Student name"
                          autoComplete="name"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cq-signup-phone" className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1">
                        Phone Number
                      </label>
                      <div className="relative">
                        <Phone className={iconClass} aria-hidden="true" />
                        <input
                          id="cq-signup-phone"
                          type="tel"
                          inputMode="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          autoComplete="tel"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Email */}
                  <div>
                    <label htmlFor="cq-signin-modal-email" className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className={iconClass} aria-hidden="true" />
                      <input
                        id="cq-signin-modal-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@medicalcollege.edu.in"
                        autoComplete="email"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {/* Row 3: College + City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="cq-signup-college" className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1">
                        College / Institution
                      </label>
                      <div className="relative">
                        <Building2 className={iconClass} aria-hidden="true" />
                        <input
                          id="cq-signup-college"
                          type="text"
                          value={college}
                          onChange={(e) => setCollege(e.target.value)}
                          placeholder="e.g. AIIMS, GMC, KMC"
                          autoComplete="organization"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cq-signup-city" className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1">
                        City
                      </label>
                      <div className="relative">
                        <MapPin className={iconClass} aria-hidden="true" />
                        <input
                          id="cq-signup-city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. New Delhi, Pune"
                          autoComplete="address-level2"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Course + Session/Year (Styled SelectDropdown) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="cq-signup-course"
                        className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1"
                      >
                        Course
                      </label>
                      <SelectDropdown
                        id="cq-signup-course"
                        testId="signup-course-select"
                        value={course}
                        options={COURSE_OPTIONS}
                        onChange={setCourse}
                        ariaLabel="Select your course"
                        minWidthClass="w-full"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cq-signup-session"
                        className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1"
                      >
                        Session / Year
                      </label>
                      <SelectDropdown
                        id="cq-signup-session"
                        testId="signup-session-select"
                        value={sessionYear}
                        options={SESSION_YEAR_OPTIONS}
                        onChange={setSessionYear}
                        ariaLabel="Select your session or year"
                        minWidthClass="w-full"
                        className="w-full"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="cq-signin-modal-email" className="block text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] mb-1">
                    College or personal email
                  </label>
                  <div className="relative">
                    <Mail className={iconClass} aria-hidden="true" />
                    <input
                      id="cq-signin-modal-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@medicalcollege.edu.in"
                      autoComplete="email"
                      className={inputBaseClass}
                    />
                  </div>
                </div>
              )}

              {/* Password Field with Show / Hide Eye Toggle (both Login & Sign Up) */}
              {authMode !== 'magic' && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="cq-signin-modal-password"
                      className="text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD]"
                    >
                      Password {isSignup ? '(min 10 chars)' : ''}
                    </label>
                    {isSignup && pwStrength.label && (
                      <span className="text-[10px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                        {pwStrength.label}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className={iconClass} aria-hidden="true" />
                    <input
                      id="cq-signin-modal-password"
                      data-testid="signin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSignup ? 'Create a strong password' : 'Enter your password'}
                      autoComplete={isSignup ? 'new-password' : 'current-password'}
                      className={`${inputBaseClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      data-testid="toggle-password-visibility"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] rounded-lg text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] hover:bg-[#E6F3F1]/70 dark:hover:bg-[#084E4A]/50 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {/* Subtle 4-segment password strength indicator on Sign Up */}
                  {isSignup && password.length > 0 && (
                    <div className="grid grid-cols-4 gap-1 mt-1.5" aria-hidden="true">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            step <= pwStrength.score
                              ? pwStrength.color
                              : 'bg-[#DFE7E7] dark:bg-[#263B46]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Primary Submit Button */}
              <button
                type="submit"
                disabled={busy}
                data-testid="signin-modal-magic-btn"
                className="cq-press w-full min-h-[44px] mt-1 px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-65"
              >
                {authMode === 'magic' ? (
                  <>
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Send Sign-In Link</span>
                  </>
                ) : authMode === 'password' ? (
                  <>
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign In</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Create Free Account</span>
                  </>
                )}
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

            {/* Quick Google OAuth Alternative */}
            <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-[#526571] dark:text-[#A3B4BE]">
              <span className="flex-1 h-px bg-[#DFE7E7] dark:bg-[#263B46]" />
              <span>or</span>
              <span className="flex-1 h-px bg-[#DFE7E7] dark:bg-[#263B46]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                data-testid="signin-modal-google-btn"
                className="cq-press min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65"
              >
                <Cloud className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                <span>Continue with Google</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="cq-press min-h-[40px] px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Continue Offline</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
              <span>Supabase PKCE auth · Zero access to Drive, Gmail, or patient records.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
