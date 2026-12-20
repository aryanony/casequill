import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { CaseQuillBrandMark } from './BrandMark.tsx';

const SPLASH_SESSION_KEY = 'casequill_splash_seen_v1';

export function shouldShowInitialSplash(search = '', forceReplay = false): boolean {
  if (forceReplay) return true;
  try {
    const rawSearch = search || (typeof window !== 'undefined' ? window.location.search : '');
    const params = new URLSearchParams(rawSearch);
    if (params.get('splash') === '1') return true;
    if (params.get('autostart') === '1' || params.get('nosplash') === '1') return false;
    if (params.has('surface') || params.has('action')) return false;
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
  } catch {
    return false;
  }
}

export function markInitialSplashSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
  } catch {
    // Safe fallback if sessionStorage is unavailable
  }
}

/**
 * Custom CaseQuill SVG Vector Mark illustrating:
 * Unstructured clinical notes -> Organized case sheet -> Completeness check -> Clear presentation.
 */
export const CaseQuillWorkflowSvg: React.FC<{
  animated?: boolean;
  className?: string;
}> = ({ animated = true, className = 'w-64 h-28' }) => (
  <svg
    viewBox="0 0 280 112"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="cqFlowTeal" x1="16" y1="24" x2="264" y2="88" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0F6B66" />
        <stop offset="0.55" stopColor="#2A8D87" />
        <stop offset="1" stopColor="#72C8C0" />
      </linearGradient>
    </defs>

    {/* Stage 1: Unstructured bedside fragments */}
    <g className={animated ? 'cq-splash-stage-1' : undefined}>
      <rect
        x="10"
        y="26"
        width="54"
        height="60"
        rx="10"
        className="fill-[#EEF3F4] dark:fill-[#182A33] stroke-[#C7D4D8] dark:stroke-[#2F4855]"
        strokeWidth="1.5"
      />
      <path d="M20 40H48" stroke="#7A8E99" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 4" />
      <path d="M20 51H54" stroke="#7A8E99" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="10 4 3 4" />
      <path d="M20 62H42" stroke="#7A8E99" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="5 5" />
      <path d="M20 73H50" stroke="#7A8E99" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="8 5" />
    </g>

    {/* Flow Connector 1 -> 2 */}
    <path
      d="M68 56C78 56 80 56 90 56"
      stroke="url(#cqFlowTeal)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="4 3"
      className={animated ? 'cq-svg-flow' : undefined}
    />
    <circle cx="79" cy="56" r="2.5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />

    {/* Stage 2: Organized Case Documentation Sheet */}
    <g className={animated ? 'cq-splash-stage-2' : undefined}>
      <rect
        x="94"
        y="16"
        width="86"
        height="80"
        rx="12"
        className="fill-white dark:fill-[#112028] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
        strokeWidth="2"
      />
      {/* Sheet header */}
      <rect
        x="104"
        y="26"
        width="44"
        height="7"
        rx="3.5"
        className="fill-[#0F6B66] dark:fill-[#72C8C0]"
      />
      <circle cx="163" cy="29.5" r="5.5" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
      <path
        d="M160.5 29.5L162.3 31.3L165.8 27.8"
        className="stroke-[#0F6B66] dark:stroke-[#72C8C0]"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Structured clinical rows */}
      <rect x="104" y="42" width="12" height="10" rx="3" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
      <rect x="120" y="44" width="48" height="6" rx="3" className="fill-[#CBD7DD] dark:fill-[#314A57]" />
      <rect x="104" y="58" width="12" height="10" rx="3" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
      <rect x="120" y="60" width="42" height="6" rx="3" className="fill-[#CBD7DD] dark:fill-[#314A57]" />
      <rect x="104" y="74" width="12" height="10" rx="3" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
      <rect x="120" y="76" width="50" height="6" rx="3" className="fill-[#CBD7DD] dark:fill-[#314A57]" />
    </g>

    {/* Flow Connector 2 -> 3 */}
    <path
      d="M184 56C194 56 196 56 206 56"
      stroke="url(#cqFlowTeal)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="4 3"
      className={animated ? 'cq-svg-flow' : undefined}
    />
    <circle cx="195" cy="56" r="2.5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />

    {/* Stage 3: Completeness Review & Clear Presentation Card */}
    <g className={animated ? 'cq-splash-stage-3' : undefined}>
      <rect
        x="210"
        y="24"
        width="60"
        height="64"
        rx="11"
        className="fill-[#E6F3F1] dark:fill-[#084E4A]/75 stroke-[#0F6B66]/45 dark:stroke-[#72C8C0]/55"
        strokeWidth="1.5"
      />
      {/* Readiness Ring */}
      <circle
        cx="240"
        cy="47"
        r="12"
        className="stroke-[#BFDAD6] dark:stroke-[#1B5752]"
        strokeWidth="3"
      />
      <path
        d="M240 35A12 12 0 1 1 229.6 53"
        className="stroke-[#0F6B66] dark:stroke-[#72C8C0]"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M235.5 47L238.7 50.2L245 43.8"
        className="stroke-[#0F6B66] dark:stroke-[#72C8C0]"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Viva Presentation Summary Bars */}
      <rect x="223" y="67" width="34" height="4" rx="2" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
      <rect x="228" y="75" width="24" height="4" rx="2" className="fill-[#526571]/60 dark:fill-[#A3B4BE]/70" />
    </g>
  </svg>
);

export interface CaseQuillSplashScreenProps {
  open: boolean;
  onDismiss: () => void;
}

/**
 * First-launch only splash experience. Auto-completes smoothly and never delays access
 * (always includes an instant Continue button and honors prefers-reduced-motion).
 */
export const CaseQuillSplashScreen: React.FC<CaseQuillSplashScreenProps> = ({
  open,
  onDismiss,
}) => {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const autoMs = reduced ? 160 : 420;
    const fadeTimer = window.setTimeout(() => setClosing(true), autoMs);
    const closeTimer = window.setTimeout(() => {
      markInitialSplashSeen();
      onDismiss();
    }, autoMs + 160);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(closeTimer);
    };
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="CaseQuill welcome splash"
      data-testid="casequill-splash-screen"
      className={`fixed inset-0 z-[70] flex items-center justify-center p-6 bg-[#F7F9F8] dark:bg-[#0B171D] transition-opacity duration-200 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="cq-glass-surface max-w-md w-full rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center gap-5">
        <CaseQuillBrandMark
          variant="lockup"
          size="md"
          decorative={false}
          alt="CaseQuill Clinical Workspace"
        />

        <CaseQuillWorkflowSvg animated className="w-full max-w-[280px] h-28" />

        <div className="space-y-1.5">
          <p className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Notes to Case Sheet to Clear Viva
          </p>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Bedside fragments · Structured sections · Honest completeness review · Clear presentation
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            markInitialSplashSeen();
            onDismiss();
          }}
          data-testid="splash-skip-btn"
          className="cq-press cq-tab-active cursor-pointer min-h-[44px] px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <span>Enter Study Desk</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

/**
 * Calm app initialization loader shown only while IndexedDB clinical drafts hydrate.
 */
export const AppInitLoader: React.FC<{ label?: string }> = ({
  label = 'Opening your CaseQuill study desk…',
}) => (
  <div
    role="status"
    aria-label={label}
    data-testid="app-init-loader"
    className="max-w-3xl mx-auto px-4 py-10 flex flex-col items-center text-center gap-6"
  >
    <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 w-full flex flex-col items-center gap-4 shadow-xs">
      <div className="inline-flex items-center gap-2.5">
        <CaseQuillBrandMark variant="mark" size="md" decorative />
        <span className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
          CaseQuill
        </span>
      </div>
      <CaseQuillWorkflowSvg animated className="w-56 h-24" />
      <div className="space-y-1">
        <p className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
          {label}
        </p>
        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
          Preparing structured case sections &amp; local offline storage…
        </p>
      </div>
    </div>
    <div className="w-full space-y-3" aria-hidden="true">
      <div className="h-14 rounded-2xl cq-shimmer border border-[#DFE7E7]/60 dark:border-[#263B46]/60" />
      <div className="h-14 rounded-2xl cq-shimmer border border-[#DFE7E7]/60 dark:border-[#263B46]/60" />
      <div className="h-14 rounded-2xl cq-shimmer border border-[#DFE7E7]/60 dark:border-[#263B46]/60" />
    </div>
  </div>
);

/**
 * Ultra-fast compositor-only top progress bar during route/surface switches.
 */
export const RouteProgressBar: React.FC<{ active: boolean }> = ({ active }) => (
  <div
    aria-hidden="true"
    data-testid="route-progress-bar"
    className={`fixed top-0 left-0 right-0 h-[3.5px] z-[80] pointer-events-none origin-left cq-neon-bar cq-progress-sheen transition-transform duration-200 ${
      active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
    }`}
  />
);

/**
 * Compact connectivity status transition indicator (offline vs reconnected).
 */
export const OfflineReconnectIndicator: React.FC<{
  isOnline: boolean;
  reconnectedRecently?: boolean;
}> = ({ isOnline, reconnectedRecently = false }) => {
  if (isOnline && !reconnectedRecently) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="connectivity-transition-banner"
      className={`cq-fade-in px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b ${
        isOnline
          ? 'bg-[#E6F4EA] dark:bg-[#103324] text-[#166534] dark:text-[#86EFAC] border-[#166534]/20'
          : 'bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border-[#C98A2B]/30'
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back online — local drafts remain safe and queued changes can sync.</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Offline ward mode active — every edit saves directly on this device.</span>
        </>
      )}
    </div>
  );
};

export const SuccessCheckBadge: React.FC<{ label: string }> = ({ label }) => (
  <span className="cq-fade-in inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] dark:text-[#86EFAC]">
    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
    <span>{label}</span>
  </span>
);

export const SyncSpinIcon: React.FC<{ syncing: boolean }> = ({ syncing }) => (
  <RefreshCw
    className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`}
    aria-hidden="true"
  />
);
