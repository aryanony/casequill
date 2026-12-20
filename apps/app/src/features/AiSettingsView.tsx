import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getStagingAuthConfig } from '../lib/supabase-client.ts';
import type { NotificationCategory } from '@casequill/ui';

type ProviderId =
  | 'google_gemini_default'
  | 'openai_default'
  | 'anthropic_default'
  | 'openai_compatible_custom';

interface ProviderGuide {
  providerId: ProviderId;
  name: string;
  models: string[];
  docsUrl: string;
  portalUrl: string;
  keyHint: string;
  billingNote: string;
  stepsNote: string;
  requiresCustomUrl?: boolean;
}

const PROVIDER_GUIDES: ProviderGuide[] = [
  {
    providerId: 'google_gemini_default',
    name: 'Google Gemini (AI Studio)',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    portalUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'Starts with AIza...',
    billingNote:
      'Usage counts against your Google AI Studio account quota and billing tier, not CaseQuill.',
    stepsNote: 'Sign in to Google AI Studio → Click "Get API key" → Create key in a dedicated project → Paste it below.',
  },
  {
    providerId: 'openai_default',
    name: 'OpenAI',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1'],
    docsUrl: 'https://platform.openai.com/docs/overview',
    portalUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'Starts with sk-...',
    billingNote: 'Usage is billed directly by OpenAI under your API organization limits.',
    stepsNote: 'Open OpenAI Platform → API Keys → Create new secret key → Restrict spend limits → Paste it below.',
  },
  {
    providerId: 'anthropic_default',
    name: 'Anthropic Claude',
    models: ['claude-3-5-haiku-latest', 'claude-3-5-sonnet-latest'],
    docsUrl: 'https://docs.anthropic.com/en/api/getting-started',
    portalUrl: 'https://console.anthropic.com/settings/keys',
    keyHint: 'Starts with sk-ant-...',
    billingNote: 'Usage is billed directly by Anthropic according to your workspace quota.',
    stepsNote: 'Open Anthropic Console → Settings → API Keys → Create key → Paste it below.',
  },
  {
    providerId: 'openai_compatible_custom',
    name: 'Custom OpenAI-Compatible Endpoint',
    models: ['llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
    docsUrl: 'https://platform.openai.com/docs/api-reference/chat',
    portalUrl: 'https://console.groq.com/keys',
    keyHint: 'Bearer API key from your HTTPS provider',
    billingNote: 'Only public HTTPS endpoints are allowed. Usage is billed solely by your chosen provider.',
    stepsNote: 'Enter your provider public HTTPS base URL, generate an API key in their console, and select a model.',
    requiresCustomUrl: true,
  },
];

interface SavedConnectionSummary {
  connectionId: string;
  providerId: string;
  displayName: string;
  selectedModel: string;
  keyFingerprintLast4: string;
  status: string;
  lastErrorSummary: string | null;
}

export interface AiSettingsViewProps {
  accessToken?: string | null;
  onNotify?: (message: string, category?: NotificationCategory) => void;
}

export const AiSettingsView: React.FC<AiSettingsViewProps> = ({ accessToken, onNotify }) => {
  const stagingCfg = getStagingAuthConfig();
  const [selectedProviderId, setSelectedProviderId] = useState<ProviderId>('google_gemini_default');
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [selectedModel, setSelectedModel] = useState(PROVIDER_GUIDES[0].models[0]);
  const [customBaseUrl, setCustomBaseUrl] = useState('https://');
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'warn' | 'error'; text: string } | null>(null);
  const [connections, setConnections] = useState<SavedConnectionSummary[]>([]);

  // Optional non-clinical formatting preferences (no clinical text stored)
  const [detailLevel, setDetailLevel] = useState<'concise' | 'balanced' | 'detailed'>('balanced');
  const [formattingStyle, setFormattingStyle] = useState<'bulleted' | 'structured_soap' | 'checklist'>('structured_soap');
  const [tone, setTone] = useState<'academic_clinical' | 'direct_ward' | 'exam_viva'>('academic_clinical');
  const [allowFallback, setAllowFallback] = useState(false);

  const guide = PROVIDER_GUIDES.find((g) => g.providerId === selectedProviderId) ?? PROVIDER_GUIDES[0];
  const backendReady = Boolean(stagingCfg.apiBaseUrl && accessToken);

  const handleSelectProvider = (id: ProviderId) => {
    setSelectedProviderId(id);
    const next = PROVIDER_GUIDES.find((g) => g.providerId === id) ?? PROVIDER_GUIDES[0];
    setSelectedModel(next.models[0]);
    setApiKeyDraft('');
    setShowKey(false);
    setStatusMessage(null);
  };

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedKey = apiKeyDraft.trim();
    if (cleanedKey.length < 10) {
      setStatusMessage({ kind: 'error', text: 'Enter a valid API key (at least 10 characters).' });
      return;
    }
    if (guide.requiresCustomUrl && !customBaseUrl.trim().startsWith('https://')) {
      setStatusMessage({ kind: 'error', text: 'Enter a public HTTPS base URL for your custom endpoint.' });
      return;
    }
    if (!backendReady) {
      // Never save raw API keys in localStorage or pretend a live connection succeeded!
      setApiKeyDraft('');
      setShowKey(false);
      setStatusMessage({
        kind: 'warn',
        text: 'For your security, personal API keys are NEVER stored in browser storage. Connect a live signed-in staging backend (VITE_API_BASE_URL + auth session) to save keys in the encrypted server vault.',
      });
      return;
    }

    setBusy(true);
    setStatusMessage(null);
    try {
      const apiBase = stagingCfg.apiBaseUrl.replace(/\/+$/, '');
      const saveRes = await fetch(`${apiBase}/api/v1/ai/byok`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          providerId: guide.providerId,
          apiKey: cleanedKey,
          selectedModel,
          customBaseUrl: guide.requiresCustomUrl ? customBaseUrl.trim() : null,
        }),
      });
      // Immediately clear secret input from React state
      setApiKeyDraft('');
      setShowKey(false);

      const saveJson = (await saveRes.json()) as {
        connection?: SavedConnectionSummary;
        error?: { message?: string };
      };
      if (!saveRes.ok || !saveJson.connection) {
        setStatusMessage({
          kind: 'error',
          text: saveJson.error?.message ?? 'Could not save your API key securely.',
        });
        return;
      }

      const testRes = await fetch(
        `${apiBase}/api/v1/ai/byok/${encodeURIComponent(saveJson.connection.connectionId)}/test`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      const testJson = (await testRes.json()) as {
        connection?: SavedConnectionSummary;
        test?: { ok: boolean; message: string; recoveryHint?: string | null };
      };
      const updated = testJson.connection ?? saveJson.connection;
      setConnections((prev) => [
        updated,
        ...prev.filter((c) => c.connectionId !== updated.connectionId),
      ]);
      if (testJson.test?.ok) {
        setStatusMessage({ kind: 'ok', text: testJson.test.message });
        onNotify?.(`Connected ${updated.displayName} securely.`);
      } else {
        setStatusMessage({
          kind: 'error',
          text: `${testJson.test?.message ?? 'Connection check failed.'}${
            testJson.test?.recoveryHint ? ` ${testJson.test.recoveryHint}` : ''
          }`,
        });
      }
    } catch {
      setApiKeyDraft('');
      setShowKey(false);
      setStatusMessage({
        kind: 'error',
        text: 'Network error contacting the encrypted credential vault. Your key was cleared from memory.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteConnection = async (connectionId: string) => {
    if (!backendReady) return;
    const apiBase = stagingCfg.apiBaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${apiBase}/api/v1/ai/byok/${encodeURIComponent(connectionId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      setConnections((prev) => prev.filter((c) => c.connectionId !== connectionId));
      setStatusMessage({ kind: 'ok', text: 'API key revoked and removed from the encrypted vault.' });
    }
  };

  const handleSavePreferences = async () => {
    if (!backendReady) {
      setStatusMessage({
        kind: 'ok',
        text: 'Formatting preferences updated for this session. Sign in with staging backend to sync across devices.',
      });
      return;
    }
    const apiBase = stagingCfg.apiBaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${apiBase}/api/v1/ai/preferences`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        responseDetailLevel: detailLevel,
        formattingStyle,
        preferredTone: tone,
        preferredProviderId: selectedProviderId,
        preferredModel: selectedModel,
        allowFallbackWithinApprovedProviders: allowFallback,
        preferByokWhenConnected: true,
      }),
    });
    if (res.ok) {
      setStatusMessage({ kind: 'ok', text: 'AI style preferences saved to your account.' });
    }
  };

  return (
    <section
      aria-label="AI settings and personal API key setup"
      data-testid="ai-settings-byok-section"
      className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-6 space-y-5"
    >
      {/* Header & Gate 0 Clinical Lock Banner */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Settings → AI Settings → Connect Your AI
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Connect Your Own AI Key (Optional BYOK)
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] max-w-2xl">
              Use your own provider API key if you want future non-clinical study helpers on your own account quota. Keys are encrypted on our backend and are never saved in your browser.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FCEDEA] dark:bg-[#4A1C19] text-[#7A2822] dark:text-[#FCEDEA] text-xs font-semibold border border-[#B64A42]/30 shrink-0">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Clinical Cases Locked OFF
          </span>
        </div>

        <div className="rounded-lg bg-[#F5F8F8] dark:bg-[#182A33] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs text-[#526571] dark:text-[#A3B4BE] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong className="text-[#172B36] dark:text-[#E2ECEF]">Clinical Safety Notice (Gate 0):</strong>{' '}
            Your real patient notes and clinical cases NEVER leave your device or go to any AI provider. Manual case capture, deterministic Case Sheets, ISBAR, and viva cue cards remain 100% available without connecting any AI key.
          </p>
        </div>
      </div>

      {/* Step 1: Choose Provider */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
          1. Choose an AI Provider
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {PROVIDER_GUIDES.map((g) => {
            const active = g.providerId === selectedProviderId;
            return (
              <button
                key={g.providerId}
                type="button"
                onClick={() => handleSelectProvider(g.providerId)}
                className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F6B66] dark:border-[#72C8C0] bg-[#E6F3F1] dark:bg-[#0D3B39] text-[#084E4A] dark:text-[#D2F2EE]'
                    : 'border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]/50'
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Official Documentation & Key Guidance */}
      <div className="rounded-xl bg-[#F8FAFA] dark:bg-[#162630] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
            2. How to get your {guide.name} API key
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={guide.portalUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[36px] px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              Get API Key <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href={guide.docsUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[36px] px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1"
            >
              Official Docs <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{guide.stepsNote}</p>
        <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
          <strong className="text-[#172B36] dark:text-[#E2ECEF]">Billing &amp; Limits:</strong> {guide.billingNote}
        </p>
      </div>

      {/* Steps 3–5: Enter Key, Pick Model, Test & Save */}
      <form onSubmit={handleSaveAndTest} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="byok-api-key" className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              3. API Key ({guide.keyHint})
            </label>
            <div className="relative flex items-center">
              <input
                id="byok-api-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="Paste your key (never saved in browser storage)"
                className="w-full min-h-[44px] pl-3 pr-11 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF]"
              />
              <button
                type="button"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-1 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md text-[#526571] dark:text-[#A3B4BE] cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="byok-model" className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              4. Supported Model
            </label>
            <select
              id="byok-model"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs text-[#172B36] dark:text-[#E2ECEF]"
            >
              {guide.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {guide.requiresCustomUrl && (
          <div className="space-y-1.5">
            <label htmlFor="byok-custom-url" className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Custom Provider HTTPS Base URL
            </label>
            <input
              id="byok-custom-url"
              type="url"
              value={customBaseUrl}
              onChange={(e) => setCustomBaseUrl(e.target.value)}
              placeholder="https://api.groq.com/openai/v1"
              className="w-full min-h-[44px] px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF]"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            {backendReady
              ? 'Encrypted backend vault connected. Keys are cleared from browser memory after saving.'
              : 'Local preview mode: live encrypted saving activates once signed in to the staging backend.'}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
            5. Save &amp; Test Connection
          </button>
        </div>
      </form>

      {statusMessage && (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
            statusMessage.kind === 'ok'
              ? 'bg-[#E6F3F1] dark:bg-[#0D3B39] border-[#0F6B66]/30 text-[#084E4A] dark:text-[#D2F2EE]'
              : statusMessage.kind === 'warn'
                ? 'bg-[#FFF4DF] dark:bg-[#4A320A] border-[#C98A2B]/40 text-[#6B4208] dark:text-[#FFE7B3]'
                : 'bg-[#FCEDEA] dark:bg-[#4A1C19] border-[#B64A42]/40 text-[#7A2822] dark:text-[#FCEDEA]'
          }`}
        >
          {statusMessage.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Step 6: Connected Providers List (Fingerprint Last-4 Only) */}
      {connections.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#EDF2F3] dark:border-[#1E333E]">
          <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
            6. Connected Keys (masked fingerprints only)
          </div>
          <div className="space-y-2">
            {connections.map((c) => (
              <div
                key={c.connectionId}
                className="rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F5F8F8] dark:bg-[#182A33] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {c.displayName} · <span className="font-mono-code">{c.selectedModel}</span>
                  </div>
                  <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    Key {c.keyFingerprintLast4} · Status: <strong>{c.status}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteConnection(c.connectionId)}
                  className="min-h-[36px] px-3 rounded-lg border border-[#B64A42]/40 text-[#7A2822] dark:text-[#FCEDEA] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Style Preferences (Zero Clinical Text Retained) */}
      <div className="pt-3 border-t border-[#EDF2F3] dark:border-[#1E333E] space-y-3">
        <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
          Non-Clinical Formatting Preferences (Editable &amp; Resettable)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Detail Level</span>
            <select
              value={detailLevel}
              onChange={(e) => setDetailLevel(e.target.value as typeof detailLevel)}
              className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF]"
            >
              <option value="concise">Concise</option>
              <option value="balanced">Balanced</option>
              <option value="detailed">Detailed</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Output Format</span>
            <select
              value={formattingStyle}
              onChange={(e) => setFormattingStyle(e.target.value as typeof formattingStyle)}
              className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF]"
            >
              <option value="structured_soap">Structured Headings</option>
              <option value="bulleted">Bullet Summary</option>
              <option value="checklist">Checklist</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Tone</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as typeof tone)}
              className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF]"
            >
              <option value="academic_clinical">Academic</option>
              <option value="direct_ward">Brief Ward Style</option>
              <option value="exam_viva">Exam Viva Prep</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#526571] dark:text-[#A3B4BE] cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={allowFallback}
              onChange={(e) => setAllowFallback(e.target.checked)}
              className="rounded border-[#CBD6D8] text-[#0F6B66]"
            />
            Allow fallback across approved providers for non-sensitive requests
          </label>
          <button
            type="button"
            onClick={() => void handleSavePreferences()}
            className="min-h-[40px] px-4 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </section>
  );
};
