import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ToggleSwitch } from '@casequill/ui';
import type { AdminEnv, AdminRole } from './admin-store.ts';

interface AdminAiProviderState {
  providerId: string;
  providerType: 'google_gemini' | 'openai' | 'anthropic' | 'openai_compatible';
  displayName: string;
  enabled: boolean;
  apiBaseUrl: string;
  defaultModel: string;
  allowedModels: string[];
  timeoutMs: number;
  maxRetries: number;
  priority: number;
  allowFallbackFrom: boolean;
  byokAllowed: boolean;
  serverEnvVarName: string | null;
  officialDocsUrl: string;
  lastTestStatus: 'not_configured' | 'connected' | 'blocked_preview';
  lastTestNote: string;
}

export interface AdminAiManagementViewProps {
  activeEnv: AdminEnv;
  previewRole: AdminRole;
  onGuardMutation: (
    allowedRoles: AdminRole[],
    action: string,
    target: string,
    targetEnv: AdminEnv | 'global',
  ) => boolean;
  onAudit: (entry: {
    action: string;
    target: string;
    environment: AdminEnv | 'global';
    reason: string;
    outcome: 'allowed' | 'denied';
  }) => void;
  onNotice: (notice: { kind: 'ok' | 'error'; message: string }) => void;
}

const INITIAL_PROVIDERS: AdminAiProviderState[] = [
  {
    providerId: 'google_gemini_default',
    providerType: 'google_gemini',
    displayName: 'Google Gemini (AI Studio)',
    enabled: false,
    apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    allowedModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    timeoutMs: 15_000,
    maxRetries: 1,
    priority: 1,
    allowFallbackFrom: false,
    byokAllowed: true,
    serverEnvVarName: 'GEMINI_API_KEY',
    officialDocsUrl: 'https://ai.google.dev/gemini-api/docs',
    lastTestStatus: 'not_configured',
    lastTestNote: 'Server key not configured in this local preview environment.',
  },
  {
    providerId: 'openai_default',
    providerType: 'openai',
    displayName: 'OpenAI',
    enabled: false,
    apiBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    allowedModels: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1'],
    timeoutMs: 15_000,
    maxRetries: 1,
    priority: 2,
    allowFallbackFrom: false,
    byokAllowed: true,
    serverEnvVarName: 'OPENAI_API_KEY',
    officialDocsUrl: 'https://platform.openai.com/docs/overview',
    lastTestStatus: 'not_configured',
    lastTestNote: 'Server key not configured in this local preview environment.',
  },
  {
    providerId: 'anthropic_default',
    providerType: 'anthropic',
    displayName: 'Anthropic Claude',
    enabled: false,
    apiBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    allowedModels: ['claude-3-5-haiku-latest', 'claude-3-5-sonnet-latest'],
    timeoutMs: 15_000,
    maxRetries: 1,
    priority: 3,
    allowFallbackFrom: false,
    byokAllowed: true,
    serverEnvVarName: 'ANTHROPIC_API_KEY',
    officialDocsUrl: 'https://docs.anthropic.com/en/api/getting-started',
    lastTestStatus: 'not_configured',
    lastTestNote: 'Server key not configured in this local preview environment.',
  },
  {
    providerId: 'openai_compatible_custom',
    providerType: 'openai_compatible',
    displayName: 'Custom OpenAI-Compatible Endpoint',
    enabled: false,
    apiBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    allowedModels: ['llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
    timeoutMs: 20_000,
    maxRetries: 0,
    priority: 4,
    allowFallbackFrom: false,
    byokAllowed: true,
    serverEnvVarName: null,
    officialDocsUrl: 'https://platform.openai.com/docs/api-reference/chat',
    lastTestStatus: 'not_configured',
    lastTestNote: 'Custom HTTPS endpoint only; internal/loopback hosts blocked by backend validator.',
  },
];

export const AdminAiManagementView: React.FC<AdminAiManagementViewProps> = ({
  activeEnv,
  previewRole,
  onGuardMutation,
  onAudit,
  onNotice,
}) => {
  const [providers, setProviders] = useState<AdminAiProviderState[]>(INITIAL_PROVIDERS);
  const [gatewayEnabled, setGatewayEnabled] = useState(false);
  const [byokAllowedGlobal, setByokAllowedGlobal] = useState(true);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('https://');
  const [customModel, setCustomModel] = useState('');
  const [testingId, setTestingId] = useState<string | null>(null);

  const handleToggleClinicalLock = () => {
    onAudit({
      action: 'ai.clinical_gate_unlock_attempt',
      target: 'clinical_data_ai_enabled',
      environment: activeEnv,
      reason: 'Gate 0 hard lock protects all clinical cases from external AI transmission',
      outcome: 'denied',
    });
    onNotice({
      kind: 'error',
      message:
        'Blocked (403 GATE_0_LOCKED): Clinical case AI remains permanently locked OFF under Gate 0 safety rules.',
    });
  };

  const handleToggleGateway = () => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'security_admin'],
        'ai.gateway_toggle',
        'ai_gateway_controls',
        activeEnv,
      )
    ) {
      return;
    }
    const next = !gatewayEnabled;
    setGatewayEnabled(next);
    onAudit({
      action: 'ai.gateway_toggle',
      target: `gatewayEnabled=${String(next)}`,
      environment: activeEnv,
      reason: 'Updated non-clinical synthetic AI gateway kill switch in preview',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: next
        ? 'Synthetic AI gateway enabled (preview). Clinical patient records remain strictly locked OFF.'
        : 'AI gateway disabled globally across all scopes.',
    });
  };

  const handleToggleProvider = (providerId: string) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'security_admin'],
        'ai.provider_toggle',
        providerId,
        activeEnv,
      )
    ) {
      return;
    }
    setProviders((prev) =>
      prev.map((p) => (p.providerId === providerId ? { ...p, enabled: !p.enabled } : p)),
    );
    onAudit({
      action: 'ai.provider_toggle',
      target: providerId,
      environment: activeEnv,
      reason: 'Toggled provider availability for non-clinical synthetic scopes',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Updated provider status for ${providerId}. Backend env credentials are still required for live probes.`,
    });
  };

  const handleToggleFallback = (providerId: string) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'security_admin'],
        'ai.provider_fallback_toggle',
        providerId,
        activeEnv,
      )
    ) {
      return;
    }
    setProviders((prev) =>
      prev.map((p) =>
        p.providerId === providerId ? { ...p, allowFallbackFrom: !p.allowFallbackFrom } : p,
      ),
    );
    onAudit({
      action: 'ai.provider_fallback_toggle',
      target: providerId,
      environment: activeEnv,
      reason: 'Updated fallback eligibility for approved non-sensitive scopes',
      outcome: 'allowed',
    });
  };

  const handleModelChange = (providerId: string, model: string) => {
    setProviders((prev) =>
      prev.map((p) => (p.providerId === providerId ? { ...p, defaultModel: model } : p)),
    );
  };

  const handleTestProvider = (providerId: string) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'security_admin', 'operations_admin'],
        'ai.provider_test_connection',
        providerId,
        activeEnv,
      )
    ) {
      return;
    }
    setTestingId(providerId);
    window.setTimeout(() => {
      setProviders((prev) =>
        prev.map((p) =>
          p.providerId === providerId
            ? {
                ...p,
                lastTestStatus: 'blocked_preview',
                lastTestNote: p.serverEnvVarName
                  ? `Honest status: no live ${p.serverEnvVarName} configured in preview. Connect staging API with server env key to run a real probe.`
                  : 'Honest status: custom endpoint requires live backend API server with HTTPS validation.',
              }
            : p,
        ),
      );
      setTestingId(null);
      onAudit({
        action: 'ai.provider_test_connection',
        target: providerId,
        environment: activeEnv,
        reason: 'Executed honest connection probe check (no credentials present in preview)',
        outcome: 'allowed',
      });
      onNotice({
        kind: 'ok',
        message: `Checked ${providerId}: backend API credentials are not provisioned in this preview, so live connectivity is honestly marked unverified.`,
      });
    }, 350);
  };

  const handleAddCustomProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'security_admin'],
        'ai.provider_create_custom',
        customName || 'custom_endpoint',
        activeEnv,
      )
    ) {
      return;
    }
    const trimmedUrl = customUrl.trim();
    if (!trimmedUrl.startsWith('https://')) {
      onNotice({
        kind: 'error',
        message: 'Only public HTTPS endpoints are allowed for custom AI providers.',
      });
      return;
    }
    if (!customName.trim() || !customModel.trim()) {
      onNotice({
        kind: 'error',
        message: 'Provide both a display name and a default model identifier.',
      });
      return;
    }
    const slug = `custom_${customName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 28)}_${Date.now().toString(36).slice(-3)}`;
    setProviders((prev) => [
      ...prev,
      {
        providerId: slug,
        providerType: 'openai_compatible',
        displayName: customName.trim(),
        enabled: false,
        apiBaseUrl: trimmedUrl,
        defaultModel: customModel.trim(),
        allowedModels: [customModel.trim()],
        timeoutMs: 20_000,
        maxRetries: 0,
        priority: prev.length + 1,
        allowFallbackFrom: false,
        byokAllowed: true,
        serverEnvVarName: null,
        officialDocsUrl: 'https://platform.openai.com/docs/api-reference/chat',
        lastTestStatus: 'not_configured',
        lastTestNote: 'Added locally (preview). Save & verify against live staging API.',
      },
    ]);
    onAudit({
      action: 'ai.provider_create_custom',
      target: slug,
      environment: activeEnv,
      reason: 'Added custom OpenAI-compatible HTTPS endpoint configuration',
      outcome: 'allowed',
    });
    setCustomName('');
    setCustomUrl('https://');
    setCustomModel('');
    setShowAddCustom(false);
    onNotice({ kind: 'ok', message: 'Custom HTTPS provider added in disabled state.' });
  };

  const enabledCount = providers.filter((p) => p.enabled).length;

  return (
    <div className="space-y-6" data-testid="admin-ai-management-view">
      {/* Header Summary Card */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Modular Multi-Provider AI Gateway
            </div>
            <h2 className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              AI Provider Management Centre
            </h2>
            <p className="text-sm text-[#526571] dark:text-[#A3B4BE] max-w-2xl">
              Manage approved backend provider adapters, model allowlists, timeouts, priority fallback rules, and user BYOK policy. No provider secrets are ever entered or displayed in this panel.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="rounded-lg bg-[#F5F8F8] dark:bg-[#182A33] border border-[#DFE7E7] dark:border-[#263B46] px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">Providers</div>
              <div className="text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">{providers.length}</div>
            </div>
            <div className="rounded-lg bg-[#F5F8F8] dark:bg-[#182A33] border border-[#DFE7E7] dark:border-[#263B46] px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">Enabled (Synth)</div>
              <div className="text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">{enabledCount}</div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-lg bg-[#FCEDEA] dark:bg-[#4A1C19] border border-[#B64A42]/30 px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-[#7A2822] dark:text-[#F5B7B1]">Clinical AI</div>
              <div className="text-sm font-bold text-[#7A2822] dark:text-[#FCEDEA] inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Locked OFF
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Global Kill Switches & Gate 0 Lock */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Global Safety Switches &amp; Gate 0 Policy ({activeEnv.toUpperCase()})
          </h3>
          <span className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">
            Preview role: <strong className="text-[#172B36] dark:text-[#E2ECEF]">{previewRole}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-[#B64A42]/40 bg-[#FCEDEA]/60 dark:bg-[#3A1816]/60 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#7A2822] dark:text-[#FCEDEA]">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                Clinical Case AI (Gate 0 Hard Lock)
              </div>
              <p className="text-xs text-[#7A2822]/90 dark:text-[#F5D0CC]">
                Real patient/clinical notes are permanently blocked from every external AI adapter until legal, zero-training, and evaluation sign-offs finish.
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleClinicalLock}
              className="min-h-[40px] w-full rounded-lg border border-[#B64A42]/50 bg-white dark:bg-[#112028] text-xs font-semibold text-[#7A2822] dark:text-[#FCEDEA] cursor-pointer"
            >
              Locked OFF — Inspect Policy
            </button>
          </div>

          <div className="rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F5F8F8] dark:bg-[#182A33] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Global Synthetic Gateway Switch
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Master switch (<code className="font-mono-code text-[11px]">CASEQUILL_AI_ENABLED</code>). Defaults OFF. Only synthetic study demos can run when enabled.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                {gatewayEnabled ? 'Enabled (Synthetic Only)' : 'Disabled Globally'}
              </span>
              <ToggleSwitch
                checked={gatewayEnabled}
                onChange={handleToggleGateway}
                label=""
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F5F8F8] dark:bg-[#182A33] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                User Personal API Keys (BYOK)
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Allows authenticated users to store encrypted personal keys for approved providers (AES-256-GCM backend vault).
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                {byokAllowedGlobal ? 'Allowed' : 'Paused'}
              </span>
              <ToggleSwitch
                checked={byokAllowedGlobal}
                onChange={() => {
                  if (
                    !onGuardMutation(
                      ['owner', 'platform_admin', 'security_admin'],
                      'ai.byok_policy_toggle',
                      'byok_connections_allowed',
                      activeEnv,
                    )
                  ) {
                    return;
                  }
                  setByokAllowedGlobal((v) => !v);
                }}
                label=""
              />
            </div>
          </div>
        </div>
      </section>

      {/* Provider Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Configured AI Provider Adapters
            </h3>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Server API keys remain strictly inside backend environment variables (zero raw keys stored here).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddCustom((s) => !s)}
            className="min-h-[40px] px-3.5 rounded-lg bg-[#0F6B66] hover:bg-[#0B534F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Custom HTTPS Provider
          </button>
        </div>

        {showAddCustom && (
          <form
            onSubmit={handleAddCustomProvider}
            className="rounded-xl bg-[#F5F8F8] dark:bg-[#182A33] border border-[#0F6B66]/30 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Display Name
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Groq Llama"
                className="w-full min-h-[42px] px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs text-[#172B36] dark:text-[#E2ECEF]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                HTTPS Base URL
              </label>
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://api.example.com/v1"
                className="w-full min-h-[42px] px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs text-[#172B36] dark:text-[#E2ECEF]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Default Model ID
              </label>
              <input
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="e.g. llama-3.3-70b-versatile"
                className="w-full min-h-[42px] px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs text-[#172B36] dark:text-[#E2ECEF]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-lg bg-[#0F6B66] hover:bg-[#0B534F] text-white text-xs font-semibold cursor-pointer"
            >
              Save Provider
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {providers.map((p) => (
            <div
              key={p.providerId}
              className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {p.displayName}
                    </h4>
                    <span className="text-[11px] font-mono-code px-2 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]">
                      P{p.priority}
                    </span>
                  </div>
                  <div className="text-xs font-mono-code text-[#526571] dark:text-[#A3B4BE] truncate">
                    {p.apiBaseUrl}
                  </div>
                </div>
                <ToggleSwitch
                  checked={p.enabled}
                  onChange={() => handleToggleProvider(p.providerId)}
                  label={p.enabled ? 'Enabled' : 'Disabled'}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    Default Model
                  </label>
                  <select
                    value={p.defaultModel}
                    onChange={(e) => handleModelChange(p.providerId, e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-[#F8FAFA] dark:bg-[#182A33] text-[#172B36] dark:text-[#E2ECEF]"
                  >
                    {p.allowedModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    Server Secret Env Var
                  </div>
                  <div className="min-h-[40px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F5F8F8] dark:bg-[#182A33] flex items-center justify-between font-mono-code text-[11px] text-[#172B36] dark:text-[#E2ECEF]">
                    <span>{p.serverEnvVarName ?? 'BYOK / Custom Only'}</span>
                    <span className="text-[#9A6208] dark:text-[#F5C56B]">Missing</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526571] dark:text-[#A3B4BE] pt-1 border-t border-[#EDF2F3] dark:border-[#1E333E]">
                <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={p.allowFallbackFrom}
                    onChange={() => handleToggleFallback(p.providerId)}
                    className="rounded border-[#CBD6D8] text-[#0F6B66]"
                  />
                  Allow non-sensitive fallback
                </label>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  Timeout {Math.round(p.timeoutMs / 1000)}s · Retries {p.maxRetries}
                </span>
              </div>

              <div className="rounded-lg bg-[#F5F8F8] dark:bg-[#182A33] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-start gap-2 min-w-0">
                  {p.lastTestStatus === 'connected' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0F6B66] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#9A6208] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span className="text-[#526571] dark:text-[#A3B4BE]">{p.lastTestNote}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={p.officialDocsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] font-semibold inline-flex items-center gap-1"
                  >
                    Docs <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleTestProvider(p.providerId)}
                    disabled={testingId === p.providerId}
                    className="min-h-[36px] px-3 rounded-lg bg-[#0F6B66] hover:bg-[#0B534F] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${testingId === p.providerId ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    Test Probe
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Safe Usage & Metadata Log Summary */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Redacted AI Usage &amp; Error Metadata
          </h3>
        </div>
        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
          Zero prompts, API keys, patient text, or clinical note payloads are ever written to usage logs. Live latency, error rate, and token counts populate automatically once backend credentials are provisioned on staging.
        </p>
      </section>
    </div>
  );
};
