import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Info,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CaseQuillIllustration, type IllustrationName } from './Illustrations.tsx';

/* -------------------------------------------------------------------------- */
/* 1. Shared Accessible Button                                                */
/* -------------------------------------------------------------------------- */

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-[#0F6B66] via-[#0E8D87] to-[#0284C7] hover:from-[#0B5A55] hover:via-[#0D7C77] hover:to-[#0369A1] dark:from-[#5EEAD4] dark:via-[#2DD4BF] dark:to-[#38BDF8] dark:hover:from-[#99F6E4] dark:hover:to-[#7DD3FC] text-white dark:text-[#032220] border border-[#0EA5A0]/35 dark:border-[#5EEAD4]/55 shadow-[0_6px_18px_-6px_rgba(14,165,160,0.52),inset_0_1px_0_rgba(255,255,255,0.3)] dark:shadow-[0_6px_20px_-6px_rgba(45,212,191,0.5),inset_0_1px_0_rgba(255,255,255,0.55)]',
  secondary:
    'bg-white/88 hover:bg-white dark:bg-[#112028]/88 dark:hover:bg-[#182A33] backdrop-blur-sm text-[#172B36] dark:text-[#E2ECEF] border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]/65 dark:hover:border-[#2DD4BF]/65 hover:shadow-[0_4px_14px_-6px_rgba(14,165,160,0.28)] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
  subtle:
    'bg-gradient-to-r from-[#E6F3F1] to-[#E5F6FA] hover:from-[#D5ECE8] hover:to-[#D5EFF6] dark:from-[#094340] dark:to-[#0D394E] dark:hover:from-[#0D5955] dark:hover:to-[#114A63] text-[#084E4A] dark:text-[#D2F2EE] border border-[#0EA5A0]/25 dark:border-[#2DD4BF]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
  ghost:
    'bg-transparent hover:bg-[#EEF5F5]/85 dark:hover:bg-[#182A33]/85 text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] border border-transparent',
  danger:
    'bg-gradient-to-r from-[#B64A42] to-[#DC2626] hover:from-[#993932] hover:to-[#B91C1C] text-white border border-transparent shadow-[0_6px_16px_-6px_rgba(220,38,38,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3 text-xs rounded-[10px]',
  md: 'min-h-[44px] px-4 text-xs sm:text-sm rounded-xl',
  lg: 'min-h-[48px] px-5 text-sm rounded-xl',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`cq-press inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
    {...rest}
  >
    {loading && <RefreshCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
    {children}
  </button>
);

/* -------------------------------------------------------------------------- */
/* 2. Semantic StatusBadge (Always Icon + Text, Never Color-Only)             */
/* -------------------------------------------------------------------------- */

export type SemanticStatus =
  | 'success'
  | 'info'
  | 'warning'
  | 'error'
  | 'pending'
  | 'sync'
  | 'review'
  | 'conflict'
  | 'disabled'
  | 'active'
  | 'security'
  | 'payment'
  | 'reminder'
  | 'release';

const STATUS_META: Record<
  SemanticStatus,
  { classes: string; Icon: React.FC<{ className?: string }> }
> = {
  success: {
    classes: 'bg-[#E6F4EA] dark:bg-[#103324] text-[#14532D] dark:text-[#86EFAC] border-[#166534]/25',
    Icon: CheckCircle2,
  },
  active: {
    classes: 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/25',
    Icon: ShieldCheck,
  },
  info: {
    classes: 'bg-[#EAF2F9] dark:bg-[#16324A] text-[#1E4768] dark:text-[#BFDBFE] border-[#356F9D]/25',
    Icon: Info,
  },
  warning: {
    classes: 'bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border-[#C98A2B]/35',
    Icon: AlertTriangle,
  },
  review: {
    classes: 'bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border-[#C98A2B]/35',
    Icon: Clock,
  },
  error: {
    classes: 'bg-[#FCEDEA] dark:bg-[#5C1C18] text-[#8C261F] dark:text-[#FECACA] border-[#B64A42]/35',
    Icon: ShieldAlert,
  },
  conflict: {
    classes: 'bg-[#FCEDEA] dark:bg-[#5C1C18] text-[#8C261F] dark:text-[#FECACA] border-[#B64A42]/35',
    Icon: AlertTriangle,
  },
  pending: {
    classes: 'bg-[#F1F5F9] dark:bg-[#1E2D36] text-[#475569] dark:text-[#CBD5E1] border-[#64748B]/25',
    Icon: Clock,
  },
  sync: {
    classes: 'bg-[#E6F5F8] dark:bg-[#0E3742] text-[#0E6073] dark:text-[#A5F3FC] border-[#0E7490]/25',
    Icon: RefreshCw,
  },
  security: {
    classes: 'bg-[#EEF2FF] dark:bg-[#1E2552] text-[#3730A3] dark:text-[#C7D2FE] border-[#4338CA]/25',
    Icon: ShieldCheck,
  },
  payment: {
    classes: 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#99F6E4] border-[#0F766E]/25',
    Icon: CreditCard,
  },
  reminder: {
    classes: 'bg-[#F3EEFE] dark:bg-[#2A1D4D] text-[#5B21B6] dark:text-[#DDD6FE] border-[#6D28D9]/25',
    Icon: Clock,
  },
  release: {
    classes: 'bg-[#EAF4FB] dark:bg-[#10334A] text-[#0369A1] dark:text-[#BAE6FD] border-[#0284C7]/25',
    Icon: Sparkles,
  },
  disabled: {
    classes: 'bg-[#EEF2F4] dark:bg-[#1A2931] text-[#64748B] dark:text-[#94A3B8] border-[#64748B]/20',
    Icon: Lock,
  },
};

export interface StatusBadgeProps {
  status: SemanticStatus;
  label: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, className = '' }) => {
  const { classes, Icon } = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border backdrop-blur-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-xs font-semibold leading-none ${classes} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Contextual HelpTooltip Popover (Plain-English Tap/Click Help)           */
/* -------------------------------------------------------------------------- */

export interface HelpTooltipProps {
  title: string;
  explanation: string;
  buttonLabel?: string;
  align?: 'left' | 'right';
}

export const HelpTooltip: React.FC<HelpTooltipProps> = ({
  title,
  explanation,
  buttonLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);
  const popoverId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const recalc = () => {
      const btn = triggerRef.current;
      if (!btn || typeof window === 'undefined') return;
      const rect = btn.getBoundingClientRect();
      const desiredW = Math.min(288, Math.max(220, window.innerWidth - 24));
      const margin = 12;
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const openUp = spaceBelow < 170 && rect.top > spaceBelow;
      const top = openUp
        ? Math.max(margin, rect.top - 150)
        : Math.min(rect.bottom + 8, window.innerHeight - 150);
      const maxLeft = Math.max(margin, window.innerWidth - desiredW - margin);
      const left = Math.max(margin, Math.min(rect.left, maxLeft));
      setCoords({ top, left, width: desiredW });
    };
    recalc();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(t) &&
        popoverRef.current &&
        !popoverRef.current.contains(t)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('resize', recalc);
    window.addEventListener('scroll', recalc, true);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('resize', recalc);
      window.removeEventListener('scroll', recalc, true);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  return (
    <div className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`Explain ${title}`}
        className="min-h-[34px] px-2 rounded-lg text-xs font-medium text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/50 inline-flex items-center gap-1 transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {buttonLabel && <span>{buttonLabel}</span>}
      </button>

      {open && coords && (
        <div
          ref={popoverRef}
          id={popoverId}
          role="dialog"
          aria-label={title}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
          }}
          className="cq-pop-enter cq-glass-surface z-[75] rounded-2xl p-3.5 text-left"
        >
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="font-headline text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {title}
            </p>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close help"
              className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-lg text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            {explanation}
          </p>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Illustrated EmptyState (Never Bare "No Data")                           */
/* -------------------------------------------------------------------------- */

export interface EmptyStateProps {
  illustration?: IllustrationName;
  title: string;
  description: string;
  primaryAction?: { label: string; onClick: () => void; testId?: string };
  secondaryAction?: { label: string; onClick: () => void; testId?: string };
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  illustration = 'empty-cases',
  title,
  description,
  primaryAction,
  secondaryAction,
}) => (
  <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 flex flex-col items-center text-center gap-4">
    <CaseQuillIllustration name={illustration} className="w-32 h-24" />
    <div className="space-y-1.5 max-w-md">
      <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
        {title}
      </h2>
      <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
        {description}
      </p>
    </div>
    {(primaryAction || secondaryAction) && (
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {primaryAction && (
          <Button
            variant="primary"
            onClick={primaryAction.onClick}
            data-testid={primaryAction.testId}
          >
            {primaryAction.label}
          </Button>
        )}
        {secondaryAction && (
          <Button
            variant="secondary"
            onClick={secondaryAction.onClick}
            data-testid={secondaryAction.testId}
          >
            {secondaryAction.label}
          </Button>
        )}
      </div>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/* 5. Calm Loading Skeleton                                                   */
/* -------------------------------------------------------------------------- */

export const SkeletonBlock: React.FC<{ rows?: number; label?: string }> = ({
  rows = 3,
  label = 'Loading content',
}) => (
  <div role="status" aria-label={label} className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="h-14 rounded-2xl cq-shimmer border border-[#DFE7E7]/60 dark:border-[#263B46]/60"
      />
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/* 6. InlineNotice Callout                                                    */
/* -------------------------------------------------------------------------- */

export interface InlineNoticeProps {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  children: React.ReactNode;
}

const NOTICE_STYLES: Record<'info' | 'success' | 'warning' | 'error', string> = {
  info: 'bg-[#EAF2F9] dark:bg-[#16324A]/60 border-[#356F9D]/25 text-[#1E4768] dark:text-[#D6EBFA]',
  success: 'bg-[#E6F4EA] dark:bg-[#103324]/70 border-[#166534]/25 text-[#166534] dark:text-[#BBF7D0]',
  warning: 'bg-[#FFF4DF] dark:bg-[#4D2E04]/60 border-[#C98A2B]/35 text-[#7A4B06] dark:text-[#FDE68A]',
  error: 'bg-[#FCEDEA] dark:bg-[#5C1C18]/60 border-[#B64A42]/35 text-[#8C261F] dark:text-[#FECACA]',
};

export const InlineNotice: React.FC<InlineNoticeProps> = ({
  tone = 'info',
  title,
  children,
}) => (
  <div className={`rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed ${NOTICE_STYLES[tone]}`}>
    {title && <p className="font-headline font-bold mb-1">{title}</p>}
    <div>{children}</div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* 7. Visual 4-Step Workflow Strip                                            */
/* -------------------------------------------------------------------------- */

export interface WorkflowStepItem {
  step: number;
  title: string;
  subtitle: string;
}

export const WorkflowStrip: React.FC<{
  steps: ReadonlyArray<WorkflowStepItem>;
  label?: string;
}> = ({ steps, label = 'How CaseQuill works' }) => (
  <section aria-label={label} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
    {steps.map((item) => (
      <div
        key={item.step}
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex items-start gap-3"
      >
        <span
          aria-hidden="true"
          className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0F6B66] via-[#0EA5A0] to-[#38BDF8] dark:from-[#2DD4BF] dark:to-[#38BDF8] text-white dark:text-[#032220] shadow-[0_4px_12px_-3px_rgba(14,165,160,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] font-headline text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums"
        >
          {item.step}
        </span>
        <div className="min-w-0">
          <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {item.title}
          </h2>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-relaxed">
            {item.subtitle}
          </p>
        </div>
      </div>
    ))}
  </section>
);

/* -------------------------------------------------------------------------- */
/* 8. Plain-Language Glossary & Admin Error Translator                        */
/* -------------------------------------------------------------------------- */

export interface PlainLanguageTerm {
  technical: string;
  everyday: string;
  whereUsed: string;
}

export const PLAIN_LANGUAGE_GLOSSARY: ReadonlyArray<PlainLanguageTerm> = [
  { technical: 'Synchronization', everyday: 'Sync your notes', whereUsed: 'Today, Cases, Account' },
  { technical: 'Authentication', everyday: 'Sign in', whereUsed: 'Account, Auth screens' },
  { technical: 'Configuration', everyday: 'Settings', whereUsed: 'Account, Admin' },
  { technical: 'Credentials', everyday: 'Connection details', whereUsed: 'Admin Setup & Registry' },
  { technical: 'Persisted locally / IndexedDB', everyday: 'Saved on this phone', whereUsed: 'Today, Cases, Offline banners' },
  { technical: 'Validation error', everyday: 'Please check this field', whereUsed: 'Forms & Feedback' },
  { technical: 'Conflict resolution', everyday: 'Two versions need checking', whereUsed: 'Sync & HTTP 409 state' },
  { technical: 'De-identification', everyday: 'Remove patient details', whereUsed: 'Copy/Export checks & Privacy' },
  { technical: 'Unauthorized (401/403)', everyday: 'You cannot open this page', whereUsed: 'System states & Admin' },
  { technical: 'API unavailable (502/503)', everyday: 'Service is temporarily unavailable', whereUsed: 'System states' },
  { technical: 'Queued Ops', everyday: 'Waiting to sync', whereUsed: 'Today & Account' },
];

export interface FriendlyDiagnostic {
  title: string;
  explanation: string;
  nextStep: string;
  severity: 'info' | 'warning' | 'error';
  technicalCode: string;
}

export function translateAdminErrorToPlainLanguage(codeOrMessage: string): FriendlyDiagnostic {
  const upper = codeOrMessage.toUpperCase();

  if (upper.includes('SUPABASE_CONNECTION_FAILED') || upper.includes('NOT CONFIGURED')) {
    return {
      title: 'Database connection needs attention',
      explanation:
        'CaseQuill cannot connect to its cloud database right now. Users can still save drafts safely on their phones.',
      nextStep: 'Open Guided Setup or Connection Details to verify the database address and key.',
      severity: 'warning',
      technicalCode: codeOrMessage,
    };
  }

  if (upper.includes('GATE_0') || upper.includes('GATE 0')) {
    return {
      title: 'AI features are safely locked off',
      explanation:
        'CaseQuill keeps all AI tools turned off until clinical and legal approvals are formally complete.',
      nextStep: 'No action needed — manual clinical notes continue working normally.',
      severity: 'info',
      technicalCode: codeOrMessage,
    };
  }

  if (upper.includes('MFA')) {
    return {
      title: 'Two-step verification is needed first',
      explanation:
        'To protect workspace settings, you need two-step sign-in (MFA) turned on before making changes.',
      nextStep: 'Turn on two-step verification on your admin account and try again.',
      severity: 'warning',
      technicalCode: codeOrMessage,
    };
  }

  if (upper.includes('403') || upper.includes('RBAC') || upper.includes('NOT PERMITTED')) {
    return {
      title: 'Your role cannot make this change',
      explanation:
        'This action is restricted to keep workspace settings safe. Your current admin role has read-only or narrower access here.',
      nextStep: 'Ask a Platform Admin or Owner if this change is needed.',
      severity: 'error',
      technicalCode: codeOrMessage,
    };
  }

  if (upper.includes('CONFIRM PRODUCTION CHANGE')) {
    return {
      title: 'Extra safety check for Live Production',
      explanation:
        'Because this affects live users, you must type the exact confirmation phrase before saving.',
      nextStep: 'Review the change carefully, type the confirmation phrase, then save again.',
      severity: 'warning',
      technicalCode: codeOrMessage,
    };
  }

  if (upper.includes('409') || upper.includes('CONFLICT')) {
    return {
      title: 'Two versions need checking',
      explanation:
        'The same record was changed on two devices. Both versions were kept so nothing is lost.',
      nextStep: 'Compare both copies and keep the one you want.',
      severity: 'warning',
      technicalCode: codeOrMessage,
    };
  }

  return {
    title: 'Something needs a quick check',
    explanation:
      'That action could not finish right now. No saved clinical notes were deleted.',
    nextStep: 'Check your entries and try once more, or open Technical Details below.',
    severity: 'warning',
    technicalCode: codeOrMessage,
  };
}
