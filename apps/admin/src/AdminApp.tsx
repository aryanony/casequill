import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Database,
  ExternalLink,
  Flag,
  Gift,
  Globe,
  HardDrive,
  IndianRupee,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  CaseQuillBrandMark,
  HelpTooltip,
  SelectDropdown,
  translateAdminErrorToPlainLanguage,
} from '@casequill/ui';
import { ALL_TEMPLATES, DEPARTMENTS_CATALOGUE } from '@casequill/templates';
import {
  createInitialAdminWorkspaceState,
  SETUP_WIZARD_STEPS,
  type AdminAuditRecord,
  type AdminEnv,
  type AdminRole,
  type FeedbackWorkflowStatus,
} from './admin-store.ts';
import { AdminAnalyticsViews } from './AdminAnalyticsViews.tsx';
import { AdminGrowthView } from './AdminGrowthView.tsx';
import { AdminMonetisationView } from './AdminMonetisationView.tsx';
import { AdminNotificationsView } from './AdminNotificationsView.tsx';
import { AdminSeoMarketingView } from './AdminSeoMarketingView.tsx';
import { AdminStorageCostView } from './AdminStorageCostView.tsx';
import { AdminAiManagementView } from './AdminAiManagementView.tsx';
import { AdminLibraryView } from './AdminLibraryView.tsx';

type AdminModuleId =
  | 'overview'
  | 'monetisation_pricing'
  | 'growth_marketing'
  | 'analytics_intel'
  | 'device_compat'
  | 'seo_marketing'
  | 'notifications_ops'
  | 'storage_cost_ops'
  | 'setup_wizard'
  | 'environments'
  | 'credentials'
  | 'deployments'
  | 'database'
  | 'feature_flags'
  | 'security'
  | 'feedback'
  | 'clinical_content'
  | 'medical_library'
  | 'users_privacy'
  | 'ai_management'
  | 'monitoring_audit';

export interface AdminAppProps {
  onReturnToClinicalApp: () => void;
}

const ENV_META: Record<
  AdminEnv,
  {
    label: string;
    bannerText: string;
    bannerClasses: string;
    badgeClasses: string;
  }
> = {
  development: {
    label: 'DEVELOPMENT',
    bannerText: 'DEVELOPMENT ENVIRONMENT — Local contract preview (not connected to live staging or production)',
    bannerClasses: 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/30',
    badgeClasses: 'bg-[#0F6B66] text-white',
  },
  staging: {
    label: 'STAGING',
    bannerText: 'STAGING ENVIRONMENT — Pre-release validation plane (Remote Supabase provisioning pending)',
    bannerClasses: 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] border-[#C98A2B]/40',
    badgeClasses: 'bg-[#9A6208] text-white',
  },
  production: {
    label: 'PRODUCTION — RESTRICTED',
    bannerText: 'PRODUCTION ENVIRONMENT — RESTRICTED (NOT READY FOR LAUNCH • Explicit confirmation phrase required for any change)',
    bannerClasses: 'bg-[#FCEDEA] dark:bg-[#7A2822] text-[#7A2822] dark:text-[#FCEDEA] border-[#B64A42]/50',
    badgeClasses: 'bg-[#B64A42] text-white',
  },
};

const FEEDBACK_STATUSES: FeedbackWorkflowStatus[] = [
  'new',
  'under_review',
  'needs_info',
  'accepted',
  'planned',
  'in_progress',
  'resolved',
  'released',
  'rejected',
  'duplicate',
  'closed',
];

type AdminGroupId = 'overview_group' | 'clinical_group' | 'growth_group' | 'platform_group' | 'security_group';

const NAV_ITEMS: Array<{
  id: AdminModuleId;
  label: string;
  shortLabel: string;
  group: AdminGroupId;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Command Centre', shortLabel: 'Overview', group: 'overview_group', Icon: LayoutDashboard },
  { id: 'analytics_intel', label: 'Analytics & Insights', shortLabel: 'Analytics', group: 'overview_group', Icon: BarChart3 },
  { id: 'monitoring_audit', label: 'Monitoring & Audit', shortLabel: 'Audit', group: 'overview_group', Icon: Activity },
  { id: 'medical_library', label: 'Medical Library & OCR', shortLabel: 'Library & OCR', group: 'clinical_group', Icon: BookOpen },
  { id: 'clinical_content', label: 'Clinical Templates', shortLabel: 'Templates', group: 'clinical_group', Icon: ClipboardCheck },
  { id: 'feedback', label: 'Feedback Intelligence', shortLabel: 'Feedback', group: 'clinical_group', Icon: MessageSquare },
  { id: 'monetisation_pricing', label: 'Pricing & Plans', shortLabel: 'Pricing', group: 'growth_group', Icon: IndianRupee },
  { id: 'growth_marketing', label: 'Growth & Referrals', shortLabel: 'Growth', group: 'growth_group', Icon: Gift },
  { id: 'seo_marketing', label: 'SEO & GEO', shortLabel: 'SEO/GEO', group: 'growth_group', Icon: Globe },
  { id: 'notifications_ops', label: 'Notifications', shortLabel: 'Notify', group: 'growth_group', Icon: Bell },
  { id: 'setup_wizard', label: 'Guided Setup', shortLabel: 'Setup', group: 'platform_group', Icon: Wrench },
  { id: 'environments', label: 'Environments', shortLabel: 'Envs', group: 'platform_group', Icon: Layers },
  { id: 'deployments', label: 'Deployments', shortLabel: 'Releases', group: 'platform_group', Icon: Rocket },
  { id: 'database', label: 'Database', shortLabel: 'Database', group: 'platform_group', Icon: Database },
  { id: 'storage_cost_ops', label: 'Storage & Costs', shortLabel: 'Storage', group: 'platform_group', Icon: HardDrive },
  { id: 'device_compat', label: 'Devices', shortLabel: 'Devices', group: 'platform_group', Icon: Cpu },
  { id: 'feature_flags', label: 'Feature Flags', shortLabel: 'Flags', group: 'platform_group', Icon: Flag },
  { id: 'security', label: 'Security & RBAC', shortLabel: 'Security', group: 'security_group', Icon: Shield },
  { id: 'credentials', label: 'Credentials', shortLabel: 'Keys', group: 'security_group', Icon: KeyRound },
  { id: 'ai_management', label: 'AI Gate', shortLabel: 'AI Gate', group: 'security_group', Icon: Cpu },
  { id: 'users_privacy', label: 'Users & Privacy', shortLabel: 'Privacy', group: 'security_group', Icon: Users },
];

const ADMIN_NAV_GROUPS: Array<{
  id: AdminGroupId;
  label: string;
  shortLabel: string;
  defaultModule: AdminModuleId;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview_group', label: 'Overview', shortLabel: 'Overview', defaultModule: 'overview', Icon: LayoutDashboard },
  { id: 'clinical_group', label: 'Clinical & Library', shortLabel: 'Clinical', defaultModule: 'medical_library', Icon: BookOpen },
  { id: 'growth_group', label: 'Growth & Plans', shortLabel: 'Growth', defaultModule: 'monetisation_pricing', Icon: IndianRupee },
  { id: 'platform_group', label: 'Platform & Infra', shortLabel: 'Platform', defaultModule: 'setup_wizard', Icon: Layers },
  { id: 'security_group', label: 'Security & AI', shortLabel: 'Security', defaultModule: 'security', Icon: Shield },
];

export const AdminApp: React.FC<AdminAppProps> = ({ onReturnToClinicalApp }) => {
  const [state, setState] = useState(() => createInitialAdminWorkspaceState());
  const [activeEnv, setActiveEnv] = useState<AdminEnv>('staging');
  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Local preview role simulation (clearly marked as preview-only; live server derives role strictly from verified JWT + admin_role_bindings)
  const [previewRole, setPreviewRole] = useState<AdminRole>('platform_admin');
  const [previewMfa, setPreviewMfa] = useState(true);
  const [changeReason, setChangeReason] = useState('Staging governance readiness check');
  const [prodConfirmInput, setProdConfirmInput] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);

  const [feedbackFilter, setFeedbackFilter] = useState<'all' | FeedbackWorkflowStatus>('all');
  const [clinicalNoteDrafts, setClinicalNoteDrafts] = useState<Record<string, string>>({});

  const envMeta = ENV_META[activeEnv];
  const currentEnvConfig = state.environments[activeEnv];
  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];
  const activeGroupId: AdminGroupId = activeNavMeta.group;
  const activeGroupMeta = ADMIN_NAV_GROUPS.find((g) => g.id === activeGroupId) ?? ADMIN_NAV_GROUPS[0];
  const activeGroupItems = NAV_ITEMS.filter((n) => n.group === activeGroupId);

  const appendAudit = (entry: Omit<AdminAuditRecord, 'id' | 'timestamp'>) => {
    const record: AdminAuditRecord = {
      id: `aaud_${Date.now().toString(36).slice(-6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    setState((prev) => ({
      ...prev,
      auditLog: [record, ...prev.auditLog],
    }));
  };

  const guardMutation = (
    allowedRoles: AdminRole[],
    action: string,
    target: string,
    targetEnv: AdminEnv | 'global',
  ): boolean => {
    if (!allowedRoles.includes(previewRole)) {
      appendAudit({
        actorRole: previewRole,
        mfaVerified: previewMfa,
        action,
        target,
        environment: targetEnv,
        reason: 'Blocked by least-privilege RBAC',
        outcome: 'denied',
      });
      setNotice({
        kind: 'error',
        message: `Blocked (403): Role "${previewRole}" is not permitted to perform "${action}".`,
      });
      return false;
    }

    if (!previewMfa) {
      appendAudit({
        actorRole: previewRole,
        mfaVerified: false,
        action,
        target,
        environment: targetEnv,
        reason: 'Blocked because verified MFA is required',
        outcome: 'denied',
      });
      setNotice({
        kind: 'error',
        message: 'Blocked (403): Verified MFA is mandatory for administrative mutations.',
      });
      return false;
    }

    if (changeReason.trim().length < 8) {
      setNotice({
        kind: 'error',
        message: 'Provide an audit reason of at least 8 characters before saving.',
      });
      return false;
    }

    if (targetEnv === 'production' && prodConfirmInput.trim() !== 'CONFIRM PRODUCTION CHANGE') {
      setNotice({
        kind: 'error',
        message:
          'Production safety gate: type "CONFIRM PRODUCTION CHANGE" in the confirmation field first.',
      });
      return false;
    }

    return true;
  };

  const handleToggleMaintenance = () => {
    if (
      !guardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'environment.maintenance_toggle',
        activeEnv,
        activeEnv,
      )
    ) {
      return;
    }
    const nextVal = !currentEnvConfig.maintenanceMode;
    setState((prev) => ({
      ...prev,
      environments: {
        ...prev.environments,
        [activeEnv]: {
          ...prev.environments[activeEnv],
          maintenanceMode: nextVal,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
    appendAudit({
      actorRole: previewRole,
      mfaVerified: previewMfa,
      action: 'environment.maintenance_toggle',
      target: activeEnv,
      environment: activeEnv,
      reason: changeReason.trim(),
      outcome: 'allowed',
    });
    setNotice({
      kind: 'ok',
      message: `${activeEnv.toUpperCase()} maintenance mode set to ${nextVal ? 'ON' : 'OFF'} (local preview; live staging API sync requires backend connection).`,
    });
  };

  const handleToggleFlag = (flagKey: string) => {
    const flag = state.flags.find((f) => f.key === flagKey);
    if (!flag) return;

    if (flag.lockedByGate0) {
      appendAudit({
        actorRole: previewRole,
        mfaVerified: previewMfa,
        action: 'feature_flag.gate0_override_blocked',
        target: flagKey,
        environment: activeEnv,
        reason: 'Gate 0 AI lock cannot be overridden via Admin UI',
        outcome: 'denied',
      });
      setNotice({
        kind: 'error',
        message:
          'Blocked (403 GATE_0_LOCKED): AI features remain permanently locked off under Gate 0 / D-04.',
      });
      return;
    }

    if (
      !guardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'feature_flag.toggle',
        flagKey,
        activeEnv,
      )
    ) {
      return;
    }

    const nextEnabled = !flag.values[activeEnv];
    setState((prev) => ({
      ...prev,
      flags: prev.flags.map((f) =>
        f.key === flagKey
          ? { ...f, values: { ...f.values, [activeEnv]: nextEnabled } }
          : f,
      ),
    }));
    appendAudit({
      actorRole: previewRole,
      mfaVerified: previewMfa,
      action: 'feature_flag.toggle',
      target: flagKey,
      environment: activeEnv,
      reason: changeReason.trim(),
      outcome: 'allowed',
    });
    setNotice({
      kind: 'ok',
      message: `Updated ${flagKey} in ${activeEnv} to ${nextEnabled ? 'enabled' : 'disabled'}.`,
    });
  };

  const handleTestCredential = (credId: string) => {
    if (
      !guardMutation(
        ['owner', 'platform_admin', 'operations_admin', 'security_admin'],
        'integration.connectivity_test',
        credId,
        activeEnv,
      )
    ) {
      return;
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      credentials: prev.credentials.map((c) =>
        c.id === credId ? { ...c, lastVerifiedAt: now } : c,
      ),
    }));
    appendAudit({
      actorRole: previewRole,
      mfaVerified: previewMfa,
      action: 'integration.connectivity_test',
      target: credId,
      environment: activeEnv,
      reason: changeReason.trim(),
      outcome: 'allowed',
    });
    setNotice({
      kind: 'ok',
      message:
        'Checked metadata status (missing in local container). No secret values were requested or displayed.',
    });
  };

  const handleUpdateFeedbackStatus = (id: string, nextStatus: FeedbackWorkflowStatus) => {
    if (
      !guardMutation(
        ['owner', 'platform_admin', 'operations_admin', 'clinical_reviewer'],
        'feedback.status_change',
        id,
        'global',
      )
    ) {
      return;
    }
    setState((prev) => ({
      ...prev,
      feedback: prev.feedback.map((item) =>
        item.id === id ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() } : item,
      ),
    }));
    appendAudit({
      actorRole: previewRole,
      mfaVerified: previewMfa,
      action: 'feedback.status_change',
      target: `${id} -> ${nextStatus}`,
      environment: 'global',
      reason: changeReason.trim(),
      outcome: 'allowed',
    });
    setNotice({ kind: 'ok', message: `Feedback ${id} moved to "${nextStatus}".` });
  };

  const handleToggleTestimonialApproval = (id: string) => {
    const item = state.feedback.find((f) => f.id === id);
    if (!item) return;
    if (!item.explicitTestimonialConsent) {
      setNotice({
        kind: 'error',
        message:
          'Blocked (400 CONSENT_REQUIRED): Private feedback cannot be approved for public testimonial use without explicit user opt-in.',
      });
      return;
    }
    if (
      !guardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'feedback.testimonial_toggle',
        id,
        'global',
      )
    ) {
      return;
    }
    setState((prev) => ({
      ...prev,
      feedback: prev.feedback.map((f) =>
        f.id === id ? { ...f, publicTestimonialApproved: !f.publicTestimonialApproved } : f,
      ),
    }));
    appendAudit({
      actorRole: previewRole,
      mfaVerified: previewMfa,
      action: 'feedback.testimonial_toggle',
      target: id,
      environment: 'global',
      reason: changeReason.trim(),
      outcome: 'allowed',
    });
    setNotice({ kind: 'ok', message: `Updated testimonial approval for ${id}.` });
  };

  const handleClinicalTemplateReview = (
    templateId: string,
    decision: 'clinician_approved' | 'changes_requested',
  ) => {
    if (previewRole !== 'clinical_reviewer') {
      appendAudit({
        actorRole: previewRole,
        mfaVerified: previewMfa,
        action: 'template.clinical_review_blocked',
        target: templateId,
        environment: 'global',
        reason: 'Separation of duties requires clinical_reviewer role',
        outcome: 'denied',
      });
      setNotice({
        kind: 'error',
        message:
          'Blocked (403 CLINICAL_REVIEWER_REQUIRED): Separation of duties enforced — switch to clinical_reviewer with MFA to sign off clinical templates.',
      });
      return;
    }

    if (!previewMfa) {
      setNotice({
        kind: 'error',
        message: 'Blocked (403 ADMIN_MFA_REQUIRED): MFA verification is required for clinical template sign-off.',
      });
      return;
    }

    const note = (clinicalNoteDrafts[templateId] ?? '').trim();
    if (note.length < 10) {
      setNotice({
        kind: 'error',
        message: 'Enter clinical review rationale (>= 10 characters) before recording sign-off.',
      });
      return;
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      templates: prev.templates.map((t) =>
        t.templateId === templateId
          ? {
              ...t,
              reviewStatus: decision,
              lastReviewedBy: 'clin_reviewer_hash',
              lastReviewedAt: now,
              notes: note,
            }
          : t,
      ),
    }));
    appendAudit({
      actorRole: previewRole,
      mfaVerified: previewMfa,
      action: `template.${decision}`,
      target: templateId,
      environment: 'global',
      reason: note,
      outcome: 'allowed',
    });
    setNotice({ kind: 'ok', message: `Recorded clinical decision (${decision}) for ${templateId}.` });
  };

  const filteredFeedback = useMemo(
    () =>
      feedbackFilter === 'all'
        ? state.feedback
        : state.feedback.filter((item) => item.status === feedbackFilter),
    [state.feedback, feedbackFilter],
  );

  return (
    <div
      data-testid="admin-control-centre"
      className="min-h-app-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] flex flex-col"
    >
      {/* Prominent Environment Identity Banner (Color + Text — Never Color Alone) */}
      <div
        role="region"
        aria-label="Active administration environment"
        data-testid="admin-env-banner"
        className={`safe-pt border-b px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${envMeta.bannerClasses}`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className={`px-2 py-0.5 rounded font-mono-code text-[11px] font-bold shrink-0 ${envMeta.badgeClasses}`}>
            {envMeta.label}
          </span>
          <span className="truncate">{envMeta.bannerText}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {(['development', 'staging', 'production'] as const).map((env) => (
            <button
              key={env}
              type="button"
              onClick={() => setActiveEnv(env)}
              data-testid={`admin-env-switch-${env}`}
              aria-pressed={activeEnv === env}
              className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-bold uppercase tracking-wide border transition-colors ${
                activeEnv === env
                  ? 'bg-[#172B36] text-white border-[#172B36] dark:bg-white dark:text-[#0B171D]'
                  : 'bg-white/70 dark:bg-[#112028]/70 text-[#172B36] dark:text-[#E2ECEF] border-current/25 hover:bg-white'
              }`}
            >
              {env}
            </button>
          ))}
        </div>
      </div>

      {/* Main Responsive Control Plane Shell */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop & Tablet Collapsible Admin Sidebar */}
        <aside
          aria-label="Admin control plane navigation"
          className={`hidden md:flex flex-col justify-between bg-white/95 dark:bg-[#112028]/95 backdrop-blur-md border-r border-[#DFE7E7] dark:border-[#263B46] sticky top-0 h-[calc(100dvh-44px)] transition-all duration-200 shrink-0 ${
            sidebarCollapsed ? 'w-[76px] px-2.5 py-3.5 items-center' : 'w-[256px] p-4'
          }`}
        >
          <div className={`flex flex-col gap-3.5 w-full overflow-y-auto cq-scroller-glass ${sidebarCollapsed ? 'items-center' : ''}`}>
            <div
              className={`flex w-full pb-3 border-b border-[#DFE7E7]/80 dark:border-[#263B46]/80 ${
                sidebarCollapsed
                  ? 'flex-col items-center gap-2.5'
                  : 'items-center justify-between gap-2.5'
              }`}
            >
              <div
                className={`flex items-center min-w-0 ${
                  sidebarCollapsed ? 'justify-center' : 'gap-2.5'
                }`}
              >
                <CaseQuillBrandMark
                  variant="mark"
                  size={sidebarCollapsed ? 'md' : 'sm'}
                  decorative
                />
                {!sidebarCollapsed && (
                  <div className="flex-1 min-w-0">
                    <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                      CaseQuill Admin
                    </div>
                    <div className="font-mono-code text-[10px] text-[#526571] dark:text-[#A3B4BE] truncate">
                      admin.casequill.in
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'}
                title={sidebarCollapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'}
                data-testid="toggle-admin-sidebar-collapse"
                className={`cq-press rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8]/90 dark:bg-[#0B171D]/85 inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] hover:border-[#0EA5A0]/50 shadow-xs shrink-0 transition-all cursor-pointer ${
                  sidebarCollapsed ? 'w-11 h-9' : 'w-9 h-9'
                }`}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <nav
              aria-label="Admin module navigation"
              className={`flex flex-col gap-1.5 w-full ${sidebarCollapsed ? 'items-center' : ''}`}
            >
              {ADMIN_NAV_GROUPS.map(({ id, label, defaultModule, Icon }) => {
                const active = activeGroupId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveModule(defaultModule)}
                    data-testid={`admin-nav-${id}`}
                    aria-current={active ? 'page' : undefined}
                    aria-label={sidebarCollapsed ? label : undefined}
                    title={sidebarCollapsed ? label : undefined}
                    className={`cq-press rounded-xl border text-sm font-semibold flex items-center transition-all cursor-pointer ${
                      sidebarCollapsed
                        ? 'w-11 h-11 px-0 justify-center'
                        : 'w-full min-h-[44px] px-3 gap-2.5'
                    } ${
                      active
                        ? 'bg-gradient-to-r from-[#E6F3F1] to-[#E5F6FA] dark:from-[#0C4646]/80 dark:to-[#0E3A4F]/75 text-[#084E4A] dark:text-[#D2F2EE] border-[#0EA5A0]/40 dark:border-[#2DD4BF]/40 shadow-[0_4px_12px_-4px_rgba(14,165,160,0.34)]'
                        : 'border-transparent text-[#526571] dark:text-[#A3B4BE] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#0F6B66] dark:text-[#5EEAD4]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {!sidebarCollapsed && <span className="truncate">{label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={onReturnToClinicalApp}
            data-testid="admin-return-clinical-btn"
            aria-label={sidebarCollapsed ? 'Return to Clinical Workspace' : undefined}
            title={sidebarCollapsed ? 'Return to Clinical Workspace' : undefined}
            className={`cq-press mt-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8]/90 dark:bg-[#0B171D]/85 text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] flex items-center justify-center hover:border-[#0EA5A0]/55 hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] transition-all cursor-pointer shrink-0 ${
              sidebarCollapsed ? 'w-11 h-11 px-0' : 'w-full min-h-[40px] px-3 gap-2'
            }`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Clinical Workspace</span>}
          </button>
        </aside>

        {/* Main Content Pane */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Governance Bar */}
          <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#112028]/95 backdrop-blur-xs border-b border-[#DFE7E7] dark:border-[#263B46] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
              <button
                type="button"
                onClick={onReturnToClinicalApp}
                className="md:hidden min-h-[40px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>App</span>
              </button>
              <CaseQuillBrandMark variant="mark" size="xs" decorative className="md:hidden" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                    {activeNavMeta.label}
                  </h1>
                  <HelpTooltip
                    title="What can Admins see?"
                    explanation="Admins manage app health, launch checks, and feature switches. Admins can never view private student case notes or raw server passwords."
                  />
                </div>
                <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  {activeGroupMeta.label} · Safe Operations Panel · AI Safely Locked Off
                </p>
              </div>
            </div>

            {/* Preview Session Role & MFA Controls (explicitly labeled preview-only) */}
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
              <label htmlFor="admin-preview-role" className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                Preview Role:
              </label>
              <SelectDropdown<AdminRole>
                id="admin-preview-role"
                testId="admin-preview-role-select"
                ariaLabel="Preview session role"
                size="sm"
                minWidthClass="min-w-[165px]"
                value={previewRole}
                onChange={setPreviewRole}
                options={[
                  { value: 'owner', label: 'owner' },
                  { value: 'platform_admin', label: 'platform_admin' },
                  { value: 'operations_admin', label: 'operations_admin' },
                  { value: 'security_admin', label: 'security_admin' },
                  { value: 'clinical_reviewer', label: 'clinical_reviewer' },
                  { value: 'support_readonly', label: 'support_readonly' },
                ]}
              />

              <button
                type="button"
                onClick={() => setPreviewMfa((m) => !m)}
                aria-pressed={previewMfa}
                data-testid="admin-preview-mfa-toggle"
                className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  previewMfa
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 border-[#0F6B66] text-[#084E4A] dark:text-[#D2F2EE]'
                    : 'bg-[#FCEDEA] dark:bg-[#7A2822]/50 border-[#B64A42] text-[#7A2822] dark:text-[#FCEDEA]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{previewMfa ? 'MFA Verified' : 'MFA Unverified'}</span>
              </button>
            </div>
          </header>

          {/* Mobile Horizontal Section Strip */}
          <nav
            aria-label="Mobile admin modules"
            className="md:hidden flex items-center gap-1.5 overflow-x-auto cq-scroller-x px-3 py-2 bg-white/88 dark:bg-[#112028]/88 backdrop-blur-md border-b border-[#DFE7E7] dark:border-[#263B46]"
          >
            {ADMIN_NAV_GROUPS.map(({ id, shortLabel, defaultModule }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveModule(defaultModule)}
                className={`cq-press min-h-[36px] px-3 rounded-lg border text-xs font-semibold whitespace-nowrap transition-all ${
                  activeGroupId === id
                    ? 'cq-tab-active'
                    : 'border-transparent text-[#526571] dark:text-[#A3B4BE]'
                }`}
              >
                {shortLabel}
              </button>
            ))}
          </nav>

          <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-5">
            {/* Compact Sub-Tabs for Active Major Section */}
            <div
              role="tablist"
              aria-label={`${activeGroupMeta.label} tabs`}
              data-testid="admin-group-tabs"
              className="flex items-center gap-1 p-1 rounded-xl bg-[#EEF3F4] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] overflow-x-auto cq-scroller-x w-fit max-w-full"
            >
              {activeGroupItems.map((item) => {
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`admin-subtab-${item.id}`}
                    onClick={() => setActiveModule(item.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#1A2F3A] text-[#0F6B66] dark:text-[#5EEAD4] shadow-xs'
                        : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Audit Reason & Production Confirmation Bar */}
            <section
              aria-label="Change governance bar"
              className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col lg:flex-row lg:items-center gap-3"
            >
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="admin-change-reason"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE] mb-1"
                >
                  Required Audit Reason (logged to append-only admin_audit_events)
                </label>
                <input
                  id="admin-change-reason"
                  type="text"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
                />
              </div>

              {activeEnv === 'production' && (
                <div className="lg:w-80 shrink-0">
                  <label
                    htmlFor="admin-prod-confirm"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-[#7A2822] dark:text-[#F29D96] mb-1"
                  >
                    Type: CONFIRM PRODUCTION CHANGE
                  </label>
                  <input
                    id="admin-prod-confirm"
                    type="text"
                    value={prodConfirmInput}
                    onChange={(e) => setProdConfirmInput(e.target.value)}
                    placeholder="CONFIRM PRODUCTION CHANGE"
                    className="w-full min-h-[38px] px-3 rounded-lg border border-[#B64A42] bg-[#FCEDEA]/50 dark:bg-[#7A2822]/30 text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF]"
                  />
                </div>
              )}
            </section>

            {/* Plain-Language Feedback & Diagnostic Banner (Expandable Technical Details for Engineers) */}
            {notice && (() => {
              const friendly =
                notice.kind === 'error'
                  ? translateAdminErrorToPlainLanguage(notice.message)
                  : null;
              return (
                <div
                  role="status"
                  data-testid="admin-action-notice"
                  className={`cq-fade-in rounded-2xl border px-4 py-3.5 text-xs sm:text-sm flex items-start gap-3 ${
                    notice.kind === 'ok'
                      ? 'bg-[#E6F4EA] dark:bg-[#103324]/70 border-[#166534]/30 text-[#166534] dark:text-[#BBF7D0]'
                      : 'bg-[#FCEDEA] dark:bg-[#5C1C18]/70 border-[#B64A42]/45 text-[#8C261F] dark:text-[#FECACA]'
                  }`}
                >
                  {notice.kind === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-1 min-w-0 flex-1">
                    {friendly ? (
                      <>
                        <p className="font-headline font-bold">{friendly.title}</p>
                        <p className="leading-relaxed">{friendly.explanation}</p>
                        <p className="text-xs font-semibold">Next step: {friendly.nextStep}</p>
                        <details className="pt-1">
                          <summary className="cursor-pointer text-[11px] font-semibold opacity-80 hover:opacity-100">
                            Show technical details
                          </summary>
                          <p className="font-mono-code text-[11px] mt-1 opacity-90 break-words">
                            {friendly.technicalCode}
                          </p>
                        </details>
                      </>
                    ) : (
                      <p className="font-medium">{notice.message}</p>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* MODULE A: Command Centre */}
            {activeModule === 'overview' && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                  <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
                    <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Public Launch Status</div>
                    <div className="font-headline text-lg font-bold text-[#7A2822] dark:text-[#F29D96] mt-1">
                      NOT READY
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-1">
                      Awaiting remote Supabase staging, clinician template approval, and legal sign-off.
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
                    <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">AI Governance Gate</div>
                    <div className="font-headline text-lg font-bold text-[#0F6B66] dark:text-[#72C8C0] mt-1">
                      GATE 0 — LOCKED OFF
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-1">
                      Zero AI requests or clinical data egress across all environments.
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
                    <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Pending Template Sign-Off</div>
                    <div className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1">
                      {state.templates.filter((t) => t.reviewStatus !== 'clinician_approved').length} / {state.templates.length} Draft v1
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-1">
                      Requires clinical_reviewer separation of duties.
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
                    <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Audit Trail Events</div>
                    <div className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1">
                      {state.auditLog.length} Logged
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-1">
                      Append-only scrubbed administrative ledger.
                    </p>
                  </div>
                </div>

                <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3">
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Hard Security &amp; Privacy Guardrails Active on This Plane
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-[#526571] dark:text-[#A3B4BE]">
                    <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] p-3 border border-[#DFE7E7] dark:border-[#263B46]">
                      <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mb-1">Zero Raw Secrets</div>
                      Secret values live solely in Supabase/Vercel secret managers. This UI only shows configured/missing metadata.
                    </div>
                    <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] p-3 border border-[#DFE7E7] dark:border-[#263B46]">
                      <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mb-1">Zero Private Case Access</div>
                      No admin role can browse, search, or decrypt user clinical notes. No user impersonation exists.
                    </div>
                    <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] p-3 border border-[#DFE7E7] dark:border-[#263B46]">
                      <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mb-1">Zero Arbitrary SQL Editor</div>
                      Database operations inspect migration versions and RLS readiness only; destructive SQL execution is prohibited.
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* GUIDED SETUP WIZARD (§17) */}
            {activeModule === 'setup_wizard' && (
              <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Guided Staging &amp; Production Setup Wizard (Zero Secret Paste-In)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] mt-1">
                    Follow each milestone sequentially. Secrets are always entered directly into your hosting or Supabase console — never pasted into this browser UI.
                  </p>
                </div>

                <ol className="flex flex-col gap-3">
                  {SETUP_WIZARD_STEPS.map((step) => (
                    <li
                      key={step.id}
                      className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold flex items-center justify-center shrink-0">
                          {step.stepNumber}
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                            {step.title}
                          </div>
                          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                            {step.summary}
                          </p>
                          <p className="text-[11px] font-mono-code text-[#0F6B66] dark:text-[#72C8C0]">
                            Verify: {step.verificationCheck}
                          </p>
                          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                            Owner: {step.owner} • Runbook: <span className="font-mono-code">{step.docsRef}</span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase shrink-0 ${
                          step.status === 'completed'
                            ? 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                            : step.status === 'blocked_external'
                              ? 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF]'
                              : 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]'
                        }`}
                      >
                        {step.status.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* MODULE B: Environments */}
            {activeModule === 'environments' && (
              <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Non-Secret Configuration — {envMeta.label}
                    </h2>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      Only non-secret hostnames, CORS origins, rate limits, and maintenance switches live here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleMaintenance}
                    data-testid="admin-toggle-maintenance-btn"
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold shrink-0 ${
                      currentEnvConfig.maintenanceMode
                        ? 'bg-[#B64A42] text-white'
                        : 'bg-[#0F6B66] text-white'
                    }`}
                  >
                    Maintenance Mode: {currentEnvConfig.maintenanceMode ? 'ON (Click to Disable)' : 'OFF (Click to Enable)'}
                  </button>
                </div>

                <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {[
                    ['Public Website URL', currentEnvConfig.siteUrl],
                    ['Private Clinical PWA URL', currentEnvConfig.appUrl],
                    ['Versioned API URL', currentEnvConfig.apiUrl],
                    ['Separate Admin Hostname', currentEnvConfig.adminUrl],
                    ['Supabase Region Policy', currentEnvConfig.supabaseRegion],
                    ['Rate Limit / Sync Batch', `${currentEnvConfig.rateLimitPerMinute}/min • Max ${currentEnvConfig.maxSyncBatchSize} ops/batch`],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3"
                    >
                      <dt className="text-[#526571] dark:text-[#A3B4BE] font-semibold">{label}</dt>
                      <dd className="font-mono-code text-[#172B36] dark:text-[#E2ECEF] mt-1 break-all">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* MODULE C: Credential Registry (Zero raw secrets!) */}
            {activeModule === 'credentials' && (
              <section
                data-testid="admin-credential-registry"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Integrations &amp; Credential Registry (Metadata Only)
                    </h2>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                      Zero raw secret storage, zero reveal buttons, zero copy-secret actions. Rotate secrets exclusively in your provider console or secret manager.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  {state.credentials.map((cred) => (
                    <div
                      key={cred.id}
                      className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                            {cred.name}
                          </span>
                          <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
                            {cred.envVarName}
                          </span>
                          <span
                            className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                              cred.status === 'configured'
                                ? 'bg-[#E6F3F1] text-[#084E4A]'
                                : 'bg-[#FFF4DF] text-[#6B4208]'
                            }`}
                          >
                            {cred.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{cred.guidance}</p>
                        <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                          Owner: {cred.owner} • Rotation cadence: {cred.rotationIntervalDays} days • Last verified:{' '}
                          {cred.lastVerifiedAt ? new Date(cred.lastVerifiedAt).toLocaleString() : 'Never (awaiting staging env)'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTestCredential(cred.id)}
                          data-testid={`test-cred-${cred.id}`}
                          className="min-h-[38px] px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
                        >
                          Verify Status
                        </button>
                        <a
                          href={cred.providerConsoleUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1"
                        >
                          <span>Provider Console</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* MODULE D: Deployments & Releases */}
            {activeModule === 'deployments' && (
              <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4">
                <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Service Release Matrix &amp; Rollback Readiness
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                        <th className="py-2 pr-4 font-semibold">Service Surface</th>
                        <th className="py-2 pr-4 font-semibold">Version</th>
                        <th className="py-2 pr-4 font-semibold">Staging Status</th>
                        <th className="py-2 font-semibold">Production Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                      {[
                        ['apps/site (Public Marketing)', '0.1.0-stage9', 'NOT_DEPLOYED_YET', 'NOT_READY'],
                        ['apps/app (Clinical PWA)', '0.1.0-stage9', 'LOCAL_BUILD_VERIFIED', 'NOT_READY'],
                        ['apps/api (/api/v1 + /api/v1/admin)', '0.1.0-stage9', 'CONTRACT_VERIFIED_LOCAL', 'NOT_READY'],
                        ['apps/admin (admin.casequill.in)', '0.1.0-stage9', 'LOCAL_BUILD_VERIFIED', 'NOT_READY'],
                      ].map(([svc, ver, stg, prod]) => (
                        <tr key={svc}>
                          <td className="py-2.5 pr-4 font-semibold text-[#172B36] dark:text-[#E2ECEF]">{svc}</td>
                          <td className="py-2.5 pr-4 font-mono-code">{ver}</td>
                          <td className="py-2.5 pr-4 font-mono-code text-[#6B4208] dark:text-[#F0B865]">{stg}</td>
                          <td className="py-2.5 font-mono-code text-[#7A2822] dark:text-[#F29D96]">{prod}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* MODULE E: Database Operations (NO SQL Editor) */}
            {activeModule === 'database' && (
              <section
                data-testid="admin-database-ops"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Database Operations &amp; Migration Registry (Read-Only)
                    </h2>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      Arbitrary SQL execution is permanently disabled in this console. Migrations are reviewed in Git and applied via versioned CLI pipelines.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#FCEDEA] dark:bg-[#7A2822]/40 text-[#7A2822] dark:text-[#FCEDEA] text-[11px] font-bold shrink-0">
                    NO SQL EDITOR
                  </span>
                </div>

                <div className="flex flex-col gap-2.5 text-xs">
                  <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
                    <div className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      supabase/migrations/0001_initial_core_schema.sql
                    </div>
                    <p className="text-[#526571] dark:text-[#A3B4BE] mt-1">
                      Status: <span className="font-semibold">AUTHORED &amp; UNTOUCHED</span> • Awaiting remote Staging Supabase provisioning for live RLS test execution.
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
                    <div className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      supabase/migrations/0002_admin_operations_feedback.sql
                    </div>
                    <p className="text-[#526571] dark:text-[#A3B4BE] mt-1">
                      Status: <span className="font-semibold">ADDITIVE PROPOSAL ONLY (NOT APPLIED)</span> • Requires D-13 approval before staging rollout. Enforces FORCE RLS and append-only audit trigger.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* MODULE F: Feature Flags (AI Gate 0 Hard-Locked) */}
            {activeModule === 'feature_flags' && (
              <section
                data-testid="admin-feature-flags"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3.5"
              >
                <div>
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Feature Flags — {envMeta.label}
                  </h2>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                    Environment-scoped controls. AI assistance is hard-locked off under Gate 0 / D-04.
                  </p>
                </div>

                <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                  {state.flags.map((flag) => {
                    const enabled = flag.values[activeEnv];
                    return (
                      <div
                        key={flag.key}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                              {flag.label}
                            </span>
                            <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                              {flag.key}
                            </span>
                          </div>
                          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{flag.description}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleFlag(flag.key)}
                          data-testid={`admin-flag-toggle-${flag.key}`}
                          className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-semibold shrink-0 inline-flex items-center gap-1.5 ${
                            flag.lockedByGate0
                              ? 'bg-[#EEF3F4] dark:bg-[#182A33] border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]'
                              : enabled
                                ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                                : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46]'
                          }`}
                        >
                          {flag.lockedByGate0 && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>
                            {flag.lockedByGate0
                              ? 'Locked OFF (Gate 0)'
                              : enabled
                                ? 'Enabled'
                                : 'Disabled'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* MODULE G: Security & RBAC */}
            {activeModule === 'security' && (
              <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4">
                <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Least-Privilege RBAC Matrix &amp; MFA Enforcement
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                        <th className="py-2 pr-4 font-semibold">Admin Role</th>
                        <th className="py-2 pr-4 font-semibold">Config / Flags</th>
                        <th className="py-2 pr-4 font-semibold">Clinical Sign-Off</th>
                        <th className="py-2 pr-4 font-semibold">Private Cases</th>
                        <th className="py-2 font-semibold">MFA Required</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                      {[
                        ['owner', 'Yes (with MFA)', 'No (Separation of duties)', 'NEVER', 'Mandatory'],
                        ['platform_admin', 'Yes (with MFA)', 'No (Separation of duties)', 'NEVER', 'Mandatory'],
                        ['operations_admin', 'Yes (with MFA)', 'No', 'NEVER', 'Mandatory'],
                        ['security_admin', 'RBAC & Audits', 'No', 'NEVER', 'Mandatory'],
                        ['clinical_reviewer', 'Read-only', 'YES (Exclusive)', 'NEVER', 'Mandatory'],
                        ['support_readonly', 'Read-only', 'No', 'NEVER', 'Mandatory'],
                      ].map(([role, cfg, clin, priv, mfa]) => (
                        <tr key={role}>
                          <td className="py-2.5 pr-4 font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">{role}</td>
                          <td className="py-2.5 pr-4">{cfg}</td>
                          <td className="py-2.5 pr-4">{clin}</td>
                          <td className="py-2.5 pr-4 font-bold text-[#7A2822] dark:text-[#F29D96]">{priv}</td>
                          <td className="py-2.5 font-semibold text-[#0F6B66] dark:text-[#72C8C0]">{mfa}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* MODULE H: Feedback Intelligence & Triage */}
            {activeModule === 'feedback' && (
              <section
                data-testid="admin-feedback-module"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[240px]">
                    <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Feedback Intelligence &amp; Workflow Triage
                    </h2>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      Full lifecycle (New → Released). Private feedback is strictly separated from explicit-consent public testimonials.
                    </p>
                  </div>

                  <SelectDropdown<'all' | FeedbackWorkflowStatus>
                    testId="admin-feedback-status-filter"
                    ariaLabel="Filter feedback by workflow status"
                    size="sm"
                    minWidthClass="min-w-[180px]"
                    value={feedbackFilter}
                    onChange={setFeedbackFilter}
                    options={[
                      { value: 'all', label: `All statuses (${state.feedback.length})` },
                      ...FEEDBACK_STATUSES.map((s) => ({ value: s, label: s })),
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-3">
                  {filteredFeedback.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1 min-w-[240px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-code text-[11px] font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                              {item.id}
                            </span>
                            <span className="text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                              {item.title}
                            </span>
                          </div>
                          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-1">{item.summary}</p>
                          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-1">
                            Category: {item.category} • Severity: {item.severity} • Surface: {item.deviceSummary}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <SelectDropdown<FeedbackWorkflowStatus>
                            ariaLabel={`Status for ${item.id}`}
                            testId={`feedback-status-${item.id}`}
                            size="sm"
                            minWidthClass="min-w-[155px]"
                            value={item.status}
                            onChange={(nextStatus) =>
                              handleUpdateFeedbackStatus(item.id, nextStatus)
                            }
                            options={FEEDBACK_STATUSES.map((s) => ({ value: s, label: s }))}
                          />

                          <button
                            type="button"
                            onClick={() => handleToggleTestimonialApproval(item.id)}
                            className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold ${
                              item.explicitTestimonialConsent
                                ? item.publicTestimonialApproved
                                  ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                                  : 'bg-white dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] border-[#0F6B66]'
                                : 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] border-[#DFE7E7]'
                            }`}
                          >
                            {item.explicitTestimonialConsent
                              ? item.publicTestimonialApproved
                                ? 'Testimonial Approved'
                                : 'Approve Testimonial'
                              : 'Private Only (No Consent)'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* MODULE I: Clinical Content Governance */}
            {activeModule === 'clinical_content' && (
              <section
                data-testid="admin-clinical-templates"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
              >
                <div>
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Clinical Template Review Queue (Separation of Duties Enforced)
                  </h2>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                    Only a verified <span className="font-mono-code font-semibold">clinical_reviewer</span> with MFA can sign off templates. Platform admins and owners are blocked by server policy.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  {state.templates.map((tpl) => (
                    <div
                      key={tpl.templateId}
                      className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                            {tpl.templateName} ({tpl.version})
                          </div>
                          <div className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">{tpl.notes}</div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase shrink-0 ${
                            tpl.reviewStatus === 'clinician_approved'
                              ? 'bg-[#E6F3F1] text-[#084E4A]'
                              : 'bg-[#FFF4DF] text-[#6B4208]'
                          }`}
                        >
                          {tpl.reviewStatus}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={clinicalNoteDrafts[tpl.templateId] ?? ''}
                          onChange={(e) =>
                            setClinicalNoteDrafts((prev) => ({
                              ...prev,
                              [tpl.templateId]: e.target.value,
                            }))
                          }
                          placeholder="Enter clinician review rationale (>= 10 chars)..."
                          className="flex-1 min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleClinicalTemplateReview(tpl.templateId, 'clinician_approved')}
                          data-testid={`approve-template-${tpl.templateId}`}
                          className="min-h-[38px] px-3.5 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold shrink-0"
                        >
                          Record Clinician Sign-Off
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live Read-Only Department & Template Registry */}
                <div className="pt-4 mt-2 border-t border-[#DFE7E7] dark:border-[#263B46] flex flex-col gap-3">
                  <div>
                    <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Department &amp; Template Catalogue ({DEPARTMENTS_CATALOGUE.filter((d) => d.status === 'available').length} published · {DEPARTMENTS_CATALOGUE.filter((d) => d.status === 'planned').length} planned)
                    </h3>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      Read-only structural registry. Private student case records are never exposed here.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                          <th className="py-2 pr-3 font-semibold">Department</th>
                          <th className="py-2 pr-3 font-semibold">Template</th>
                          <th className="py-2 pr-3 font-semibold">Version</th>
                          <th className="py-2 pr-3 font-semibold">Sections / Fields</th>
                          <th className="py-2 font-semibold">Governance Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                        {ALL_TEMPLATES.map((tpl) => (
                          <tr key={tpl.templateId}>
                            <td className="py-2 pr-3 font-semibold text-[#172B36] dark:text-[#E2ECEF]">{tpl.departmentName}</td>
                            <td className="py-2 pr-3">{tpl.name}</td>
                            <td className="py-2 pr-3 font-mono-code">v{tpl.version}</td>
                            <td className="py-2 pr-3 font-mono-code">{tpl.sections.length} / {tpl.fields.length}</td>
                            <td className="py-2">
                              <span className="px-2 py-0.5 rounded bg-[#FFF4DF] text-[#6B4208] text-[10px] font-semibold uppercase">
                                {tpl.reviewStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {/* MODULE J: Users & Privacy Operations (Metadata Only — ZERO Private Cases!) */}
            {activeModule === 'users_privacy' && (
              <section
                data-testid="admin-users-privacy"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
              >
                <div className="rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/40 border border-[#0F6B66]/30 p-3 flex items-start gap-2.5 text-xs text-[#084E4A] dark:text-[#D2F2EE]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    Privacy boundary enforced: This console displays anonymized account metadata and DPDP export/deletion SLA queues only. Private clinical case content is never accessible to administrators, and user impersonation is disabled.
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                        <th className="py-2 pr-4 font-semibold">User Hash</th>
                        <th className="py-2 pr-4 font-semibold">Academic Role</th>
                        <th className="py-2 pr-4 font-semibold">Account Status</th>
                        <th className="py-2 pr-4 font-semibold">Privacy Queue</th>
                        <th className="py-2 font-semibold">Private Case Access</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                      <tr>
                        <td className="py-2.5 pr-4 font-mono-code">usr_a19f4e02</td>
                        <td className="py-2.5 pr-4">student</td>
                        <td className="py-2.5 pr-4">active</td>
                        <td className="py-2.5 pr-4">Data export completed</td>
                        <td className="py-2.5 font-bold text-[#7A2822] dark:text-[#F29D96]">PROHIBITED</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-mono-code">usr_b73c9d11</td>
                        <td className="py-2.5 pr-4">intern</td>
                        <td className="py-2.5 pr-4">active</td>
                        <td className="py-2.5 pr-4">None pending</td>
                        <td className="py-2.5 font-bold text-[#7A2822] dark:text-[#F29D96]">PROHIBITED</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* MODULE K: Monitoring, Incidents & Append-Only Audit Log */}
            {activeModule === 'monitoring_audit' && (
              <section
                data-testid="admin-audit-log"
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
              >
                <div>
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Append-Only Admin Audit Trail (Zero Secrets / Zero Clinical Text)
                  </h2>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                    Every allowed and denied administrative action is recorded immutably.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  {state.auditLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                            {entry.action}
                          </span>
                          <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                            target={entry.target} • env={entry.environment}
                          </span>
                        </div>
                        <p className="text-[#526571] dark:text-[#A3B4BE]">
                          Role: {entry.actorRole} (MFA: {entry.mfaVerified ? 'yes' : 'no'}) • Reason: {entry.reason}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase shrink-0 ${
                          entry.outcome === 'allowed'
                            ? 'bg-[#E6F3F1] text-[#084E4A]'
                            : 'bg-[#FCEDEA] text-[#7A2822]'
                        }`}
                      >
                        {entry.outcome}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {/* MODULE L: Analytics, Device Intelligence, Consent & Google Integrations (12 Views) */}
            {(activeModule === 'analytics_intel' || activeModule === 'device_compat') && (
              <AdminAnalyticsViews
                previewRole={previewRole}
                initialView={
                  activeModule === 'device_compat' ? 'device_intelligence' : 'analytics_overview'
                }
              />
            )}
            {/* MODULE M: SEO, GEO, AEO, AIO, AMO, SMO, AIX, AX & Performance Marketing Hub */}
            {activeModule === 'seo_marketing' && (
              <AdminSeoMarketingView previewRole={previewRole} />
            )}

            {/* MODULE N: Notification Governance, Quiet Hours & Delivery Diagnostics */}
            {activeModule === 'notifications_ops' && (
              <AdminNotificationsView
                templates={state.notificationTemplates}
                failedEvents={state.failedNotificationEvents}
                quietPolicy={state.quietHoursPolicy}
                auditEvents={state.auditLog}
                pushBackendConfigured={state.credentials.some(
                  (c) => c.id === 'cred_vapid' && c.status === 'configured',
                )}
                onSaveTemplate={(category, patch) => {
                  if (
                    !guardMutation(
                      ['owner', 'platform_admin', 'operations_admin'],
                      'notifications.template_update',
                      category,
                      activeEnv,
                    )
                  ) {
                    return {
                      ok: false,
                      error: 'Blocked by RBAC/MFA/Production gate. Inspect banner above for details.',
                    };
                  }
                  setState((prev) => ({
                    ...prev,
                    notificationTemplates: prev.notificationTemplates.map((t) =>
                      t.category === category ? { ...t, ...patch } : t,
                    ),
                  }));
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    action: 'notifications.template_update',
                    target: category,
                    environment: activeEnv,
                    reason: changeReason.trim(),
                    outcome: 'allowed',
                  });
                  return { ok: true };
                }}
                onRetryFailedEvent={(id) => {
                  if (
                    !guardMutation(
                      ['owner', 'platform_admin', 'operations_admin'],
                      'notifications.delivery_retry',
                      id,
                      activeEnv,
                    )
                  ) {
                    return;
                  }
                  setState((prev) => ({
                    ...prev,
                    failedNotificationEvents: prev.failedNotificationEvents.map((ev) =>
                      ev.id === id ? { ...ev, status: 'retried' } : ev,
                    ),
                  }));
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    action: 'notifications.delivery_retry',
                    target: id,
                    environment: activeEnv,
                    reason: changeReason.trim(),
                    outcome: 'allowed',
                  });
                  setNotice({
                    kind: 'ok',
                    message: `Queued safe delivery retry for event ${id}.`,
                  });
                }}
                onUpdateQuietPolicy={(next) => {
                  if (
                    !guardMutation(
                      ['owner', 'platform_admin', 'operations_admin'],
                      'notifications.quiet_policy_update',
                      'quiet_hours_policy',
                      activeEnv,
                    )
                  ) {
                    return;
                  }
                  setState((prev) => ({ ...prev, quietHoursPolicy: next }));
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    action: 'notifications.quiet_policy_update',
                    target: 'quiet_hours_policy',
                    environment: activeEnv,
                    reason: changeReason.trim(),
                    outcome: 'allowed',
                  });
                }}
              />
            )}
            {/* MODULE O: Storage, Backups, Freemium Quotas & Unit Economics Ops */}
            {activeModule === 'storage_cost_ops' && (
              <AdminStorageCostView
                activeEnv={activeEnv}
                onGuardMutation={guardMutation}
                onAudit={(entry) =>
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    ...entry,
                  })
                }
                onNotice={setNotice}
              />
            )}

            {/* MODULE P: Monetisation, Dynamic Pricing, Coupons & Revenue Ops */}
            {activeModule === 'monetisation_pricing' && (
              <AdminMonetisationView
                activeEnv={activeEnv}
                previewRole={previewRole}
                onGuardMutation={guardMutation}
                onAudit={(entry) =>
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    ...entry,
                  })
                }
                onNotice={setNotice}
              />
            )}

            {/* MODULE Q: Growth, Referrals, Affiliates & Campus Ambassadors */}
            {activeModule === 'growth_marketing' && (
              <AdminGrowthView
                activeEnv={activeEnv}
                previewRole={previewRole}
                onGuardMutation={guardMutation}
                onAudit={(entry) =>
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    ...entry,
                  })
                }
                onNotice={setNotice}
              />
            )}

            {/* MODULE R: Multi-Provider AI Management Centre */}
            {activeModule === 'ai_management' && (
              <AdminAiManagementView
                activeEnv={activeEnv}
                previewRole={previewRole}
                onGuardMutation={guardMutation}
                onAudit={(entry) =>
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    ...entry,
                  })
                }
                onNotice={setNotice}
              />
            )}
            {/* MODULE S: Medical Library, OCR Queue & Separation-of-Duties Review */}
            {activeModule === 'medical_library' && (
              <AdminLibraryView
                activeEnv={activeEnv}
                previewRole={previewRole}
                previewMfa={previewMfa}
                onGuardMutation={guardMutation}
                onAudit={(entry) =>
                  appendAudit({
                    actorRole: previewRole,
                    mfaVerified: previewMfa,
                    ...entry,
                  })
                }
                onNotice={setNotice}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
