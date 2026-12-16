import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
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
    'bg-[#0F6B66] hover:bg-[#084E4A] dark:bg-[#72C8C0] dark:hover:bg-[#8ED6CF] text-white dark:text-[#003734] border border-transparent shadow-xs',
  secondary:
    'bg-white hover:bg-[#F7F9F8] dark:bg-[#112028] dark:hover:bg-[#182A33] text-[#172B36] dark:text-[#E2ECEF] border border-[#DFE7E7] dark:border-[#263B46]',
  subtle:
    'bg-[#E6F3F1] hover:bg-[#D5ECE8] dark:bg-[#084E4A] dark:hover:bg-[#0D625D] text-[#084E4A] dark:text-[#D2F2EE] border border-transparent',
  ghost:
    'bg-transparent hover:bg-[#EEF3F4] dark:hover:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] border border-transparent',
  danger:
    'bg-[#B64A42] hover:bg-[#993932] text-white border border-transparent',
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
  | 'active';

const STATUS_META: Record<
  SemanticStatus,
  { classes: string; Icon: React.FC<{ className?: string }> }
> = {
  success: {
    classes: 'bg-[#E6F4EA] dark:bg-[#103324] text-[#166534] dark:text-[#86EFAC] border-[#166534]/20',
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
    classes: 'bg-[#E6F3F1] dark:bg-[#0C3B38] text-[#0F6B66] dark:text-[#72C8C0] border-[#0F6B66]/25',
    Icon: RefreshCw,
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold leading-none ${classes} ${className}`}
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
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`Explain ${title}`}
        className="min-h-[32px] px-2 rounded-lg text-xs font-medium text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/50 inline-flex items-center gap-1 transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {buttonLabel && <span>{buttonLabel}</span>}
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={title}
          className={`cq-fade-in absolute z-40 top-full mt-2 w-64 sm:w-72 rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-lg p-3.5 text-left ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="font-headline text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {title}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help"
              className="p-0.5 rounded text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36]"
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
        className="h-14 rounded-2xl bg-[#EEF3F4] dark:bg-[#182A33] border border-[#DFE7E7]/60 dark:border-[#263B46]/60 animate-pulse"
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
          className="w-7 h-7 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#0F6B66] dark:text-[#72C8C0] font-headline text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums"
        >
          {item.step}
        </span>
        <div className="min-w-0">
          <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {item.title}
          </h3>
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
