/**
 * Central Multi-Provider AI Gateway & In-Memory Control Store.
 *
 * Guarantees:
 * - Clinical case AI stays PERMANENTLY LOCKED OFF under Gate 0 (D-04).
 * - Global kill switch (`CASEQUILL_AI_ENABLED`) defaults `false`.
 * - User BYOK keys are encrypted with AES-256-GCM bound to owner userId AAD,
 *   isolated strictly per user, and never returned or logged in plaintext.
 * - Fallback routing runs ONLY across admin-approved providers enabled for
 *   non-sensitive synthetic scopes when the caller permits fallback.
 * - Logs store ONLY redacted operational metadata (zero prompt/clinical text).
 */

import crypto from 'node:crypto';
import type {
  AiByokConnectionPublic,
  AiConnectionStatus,
  AiFeatureScope,
  AiFeedbackEvent,
  AiProviderConfigPublic,
  AiUserPreferences,
} from '@casequill/schemas';
import { AI_PROVIDER_ADAPTERS } from './adapters.ts';
import {
  decryptApiKeySecret,
  encryptApiKeySecret,
  redactSecretsFromText,
  type EncryptedSecretEnvelope,
} from './crypto-vault.ts';
import {
  buildDefaultProviderConfigs,
  type AiFeedbackStoredEvent,
  type AiGatewayResult,
  type AiGenerateRequest,
  type AiGlobalControls,
  type AiPromptTemplateRecord,
  type AiTestConnectionResult,
  type AiUsageMetadataLog,
} from './types.ts';
import { validateExternalProviderBaseUrl } from './url-guard.ts';

interface StoredByokRecord extends AiByokConnectionPublic {
  ownerUserId: string;
  secretEnvelope: EncryptedSecretEnvelope;
}

function hashOwner(userId: string): string {
  return crypto.createHash('sha256').update(userId).digest('hex').slice(0, 12);
}

export class AiProviderGateway {
  readonly providers = new Map<string, AiProviderConfigPublic>();
  private readonly byokConnections = new Map<string, StoredByokRecord>();
  private readonly userPreferences = new Map<string, AiUserPreferences>();
  readonly usageLogs: AiUsageMetadataLog[] = [];
  readonly feedbackEvents: AiFeedbackStoredEvent[] = [];
  readonly promptRegistry: AiPromptTemplateRecord[] = [
    {
      promptId: 'synthetic_study_v1',
      version: '1.0.0',
      scope: 'synthetic_study_preview',
      description: 'Formats synthetic educational study notes (never real patient records).',
      syntheticOnly: true,
      active: true,
      systemTemplate:
        'You are a careful medical education formatting assistant. Never invent findings or diagnose. Label unknown information clearly.',
    },
    {
      promptId: 'onboarding_help_v1',
      version: '1.0.0',
      scope: 'onboarding_help_preview',
      description: 'Answers non-clinical questions about using CaseQuill templates and shortcuts.',
      syntheticOnly: true,
      active: true,
      systemTemplate:
        'Explain CaseQuill documentation workflows concisely using plain language. Do not give patient care advice.',
    },
  ];

  readonly controls: AiGlobalControls;
  private readonly probeEnv: (name: string) => boolean;
  private readonly getServerKey: (envVarName: string) => string;
  private readonly fetchImpl: typeof fetch;

  constructor(options?: {
    probeEnv?: (name: string) => boolean;
    getServerKey?: (envVarName: string) => string;
    fetchImpl?: typeof fetch;
    initialGatewayEnabled?: boolean;
  }) {
    this.probeEnv = options?.probeEnv ?? ((name) => Boolean(process.env[name]?.trim()));
    this.getServerKey = options?.getServerKey ?? ((name) => process.env[name]?.trim() ?? '');
    this.fetchImpl = options?.fetchImpl ?? globalThis.fetch;

    const envEnabled =
      options?.initialGatewayEnabled ?? process.env.CASEQUILL_AI_ENABLED === 'true';

    this.controls = {
      gatewayEnabled: envEnabled,
      clinicalDataAiEnabled: false, // Hard-locked OFF under Gate 0
      syntheticPreviewEnabled: envEnabled,
      byokConnectionsAllowed: true,
      updatedAt: new Date().toISOString(),
    };

    for (const p of buildDefaultProviderConfigs(this.probeEnv)) {
      this.providers.set(p.providerId, p);
    }
  }

  listProvidersPublic(): AiProviderConfigPublic[] {
    return Array.from(this.providers.values())
      .map((p) => ({
        ...p,
        serverKeyConfigured: p.serverEnvVarName ? this.probeEnv(p.serverEnvVarName) : false,
      }))
      .sort((a, b) => a.priority - b.priority);
  }

  getProviderPublic(providerId: string): AiProviderConfigPublic | null {
    const found = this.providers.get(providerId);
    if (!found) return null;
    return {
      ...found,
      serverKeyConfigured: found.serverEnvVarName ? this.probeEnv(found.serverEnvVarName) : false,
    };
  }

  updateProviderConfig(
    providerId: string,
    patch: Partial<
      Pick<
        AiProviderConfigPublic,
        | 'displayName'
        | 'enabled'
        | 'apiBaseUrl'
        | 'defaultModel'
        | 'allowedModels'
        | 'timeoutMs'
        | 'maxRetries'
        | 'priority'
        | 'allowFallbackFrom'
        | 'allowedScopes'
        | 'byokAllowed'
      >
    >,
  ): { ok: true; provider: AiProviderConfigPublic } | { ok: false; code: string; message: string; httpStatus: number } {
    const current = this.providers.get(providerId);
    if (!current) {
      return { ok: false, code: 'AI_PROVIDER_NOT_FOUND', message: 'AI provider not found.', httpStatus: 404 };
    }
    if (patch.apiBaseUrl !== undefined) {
      const check = validateExternalProviderBaseUrl(patch.apiBaseUrl);
      if (!check.valid) {
        return {
          ok: false,
          code: 'AI_INVALID_ENDPOINT',
          message: check.reason ?? 'Invalid provider HTTPS endpoint.',
          httpStatus: 400,
        };
      }
      current.apiBaseUrl = check.normalizedUrl!;
    }
    if (patch.displayName !== undefined) current.displayName = patch.displayName.trim();
    if (patch.enabled !== undefined) current.enabled = patch.enabled;
    if (patch.allowedModels !== undefined && patch.allowedModels.length > 0) {
      current.allowedModels = [...new Set(patch.allowedModels.map((m) => m.trim()).filter(Boolean))];
    }
    if (patch.defaultModel !== undefined) {
      current.defaultModel = patch.defaultModel.trim();
      if (!current.allowedModels.includes(current.defaultModel)) {
        current.allowedModels = [current.defaultModel, ...current.allowedModels];
      }
    }
    if (patch.timeoutMs !== undefined) current.timeoutMs = patch.timeoutMs;
    if (patch.maxRetries !== undefined) current.maxRetries = patch.maxRetries;
    if (patch.priority !== undefined) current.priority = patch.priority;
    if (patch.allowFallbackFrom !== undefined) current.allowFallbackFrom = patch.allowFallbackFrom;
    if (patch.allowedScopes !== undefined) current.allowedScopes = patch.allowedScopes;
    if (patch.byokAllowed !== undefined) current.byokAllowed = patch.byokAllowed;
    current.updatedAt = new Date().toISOString();
    return { ok: true, provider: this.getProviderPublic(providerId)! };
  }

  upsertCustomProvider(input: {
    providerId: string;
    displayName: string;
    apiBaseUrl: string;
    defaultModel: string;
    allowedModels: string[];
    timeoutMs: number;
    priority: number;
  }): { ok: true; provider: AiProviderConfigPublic } | { ok: false; code: string; message: string; httpStatus: number } {
    if (this.providers.has(input.providerId)) {
      return { ok: false, code: 'AI_PROVIDER_EXISTS', message: 'A provider with this ID already exists.', httpStatus: 409 };
    }
    const urlCheck = validateExternalProviderBaseUrl(input.apiBaseUrl);
    if (!urlCheck.valid) {
      return {
        ok: false,
        code: 'AI_INVALID_ENDPOINT',
        message: urlCheck.reason ?? 'Invalid HTTPS endpoint.',
        httpStatus: 400,
      };
    }
    const now = new Date().toISOString();
    const record: AiProviderConfigPublic = {
      providerId: input.providerId,
      providerType: 'openai_compatible',
      displayName: input.displayName.trim(),
      enabled: false,
      apiBaseUrl: urlCheck.normalizedUrl!,
      defaultModel: input.defaultModel.trim(),
      allowedModels: [...new Set([input.defaultModel.trim(), ...input.allowedModels.map((m) => m.trim())])],
      timeoutMs: input.timeoutMs,
      maxRetries: 0,
      priority: input.priority,
      allowFallbackFrom: false,
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ['synthetic_study_preview'],
      serverEnvVarName: null,
      serverKeyConfigured: false,
      byokAllowed: true,
      officialDocsUrl: 'https://platform.openai.com/docs/api-reference/chat',
      apiKeyPortalUrl: urlCheck.normalizedUrl!,
      keyFormatHint: 'Bearer API key issued by your custom provider',
      billingResponsibilityNotice:
        'Custom endpoint usage is billed and governed solely by the provider you configure.',
      lastTestedAt: null,
      lastTestStatus: 'not_configured',
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now,
    };
    this.providers.set(record.providerId, record);
    return { ok: true, provider: record };
  }

  updateControls(patch: {
    gatewayEnabled?: boolean;
    syntheticPreviewEnabled?: boolean;
    byokConnectionsAllowed?: boolean;
    clinicalDataAiEnabled?: boolean;
  }): { ok: true; controls: AiGlobalControls } | { ok: false; code: string; message: string; httpStatus: number } {
    if (patch.clinicalDataAiEnabled === true) {
      return {
        ok: false,
        code: 'GATE_0_LOCKED',
        message:
          'Clinical case AI remains hard-locked OFF under Gate 0 legal, privacy, and clinical safety rules.',
        httpStatus: 403,
      };
    }
    if (patch.gatewayEnabled !== undefined) this.controls.gatewayEnabled = patch.gatewayEnabled;
    if (patch.syntheticPreviewEnabled !== undefined) {
      this.controls.syntheticPreviewEnabled = patch.syntheticPreviewEnabled;
    }
    if (patch.byokConnectionsAllowed !== undefined) {
      this.controls.byokConnectionsAllowed = patch.byokConnectionsAllowed;
    }
    this.controls.updatedAt = new Date().toISOString();
    return { ok: true, controls: { ...this.controls } };
  }

  async testAdminProvider(providerId: string): Promise<AiTestConnectionResult> {
    const provider = this.providers.get(providerId);
    const now = new Date().toISOString();
    if (!provider) {
      return {
        ok: false,
        providerId,
        providerType: 'openai_compatible',
        model: 'unknown',
        status: 'configuration_incomplete',
        latencyMs: 0,
        message: 'Provider configuration not found.',
        recoveryHint: 'Reload providers and select a valid provider ID.',
        testedAt: now,
        mode: 'blocked_configuration',
      };
    }
    const serverKey = provider.serverEnvVarName ? this.getServerKey(provider.serverEnvVarName) : '';
    if (!serverKey) {
      provider.lastTestedAt = now;
      provider.lastTestStatus = 'not_configured';
      provider.lastTestLatencyMs = 0;
      provider.lastTestErrorSummary = provider.serverEnvVarName
        ? `Server secret ${provider.serverEnvVarName} is not configured in this environment.`
        : 'No server-side key configured for this custom endpoint.';
      return {
        ok: false,
        providerId,
        providerType: provider.providerType,
        model: provider.defaultModel,
        status: 'not_configured',
        latencyMs: 0,
        message: provider.lastTestErrorSummary,
        recoveryHint: 'Add the provider key to the backend environment variables and restart the server.',
        testedAt: now,
        mode: 'blocked_configuration',
      };
    }

    const adapter = AI_PROVIDER_ADAPTERS[provider.providerType];
    const result = await adapter.testConnection(
      {
        providerId: provider.providerId,
        providerType: provider.providerType,
        apiBaseUrl: provider.apiBaseUrl,
        model: provider.defaultModel,
        apiKey: serverKey,
        timeoutMs: provider.timeoutMs,
      },
      this.fetchImpl,
    );

    provider.lastTestedAt = result.testedAt;
    provider.lastTestStatus = result.status;
    provider.lastTestLatencyMs = result.latencyMs;
    provider.lastTestErrorSummary = result.ok ? null : redactSecretsFromText(result.message, [serverKey]);
    provider.updatedAt = result.testedAt;

    this.recordUsage({
      userIdHash: null,
      providerId: provider.providerId,
      providerType: provider.providerType,
      model: provider.defaultModel,
      scope: 'system_eval_synthetic',
      outcome: 'test_probe',
      status: result.status,
      latencyMs: result.latencyMs,
      inputTokens: null,
      outputTokens: null,
      byokUsed: false,
      fallbackUsed: false,
    });

    return result;
  }

  // ---------------- User BYOK Connection Vault ----------------

  listUserByokPublic(ownerUserId: string): AiByokConnectionPublic[] {
    const out: AiByokConnectionPublic[] = [];
    for (const rec of this.byokConnections.values()) {
      if (rec.ownerUserId === ownerUserId) {
        const { ownerUserId: _o, secretEnvelope: _s, ...pub } = rec;
        out.push(pub);
      }
    }
    return out;
  }

  saveUserByokConnection(input: {
    ownerUserId: string;
    providerId: string;
    apiKey: string;
    selectedModel: string;
    customBaseUrl?: string | null;
  }):
    | { ok: true; connection: AiByokConnectionPublic }
    | { ok: false; code: string; message: string; httpStatus: number } {
    if (!this.controls.byokConnectionsAllowed) {
      return {
        ok: false,
        code: 'BYOK_DISABLED_BY_ADMIN',
        message: 'Personal API key connections are temporarily disabled by the administrator.',
        httpStatus: 403,
      };
    }
    const provider = this.providers.get(input.providerId);
    if (!provider || !provider.byokAllowed) {
      return {
        ok: false,
        code: 'AI_PROVIDER_NOT_AVAILABLE',
        message: 'Selected AI provider does not support personal API keys.',
        httpStatus: 400,
      };
    }
    let normalizedCustomUrl: string | null = null;
    if (provider.providerType === 'openai_compatible') {
      const targetUrl = input.customBaseUrl?.trim() || provider.apiBaseUrl;
      const check = validateExternalProviderBaseUrl(targetUrl);
      if (!check.valid) {
        return {
          ok: false,
          code: 'AI_INVALID_ENDPOINT',
          message: check.reason ?? 'Custom endpoint must be a public HTTPS URL.',
          httpStatus: 400,
        };
      }
      normalizedCustomUrl = check.normalizedUrl!;
    } else if (input.customBaseUrl) {
      return {
        ok: false,
        code: 'AI_CUSTOM_URL_NOT_ALLOWED',
        message: 'Custom endpoints are only supported for OpenAI-compatible providers.',
        httpStatus: 400,
      };
    }

    const trimmedModel = input.selectedModel.trim();
    if (!trimmedModel || trimmedModel.length > 120) {
      return {
        ok: false,
        code: 'AI_INVALID_MODEL',
        message: 'Select a valid model identifier.',
        httpStatus: 400,
      };
    }

    let envelope: EncryptedSecretEnvelope;
    try {
      envelope = encryptApiKeySecret(input.apiKey, `${input.ownerUserId}:${provider.providerId}`);
    } catch {
      return {
        ok: false,
        code: 'AI_INVALID_API_KEY_FORMAT',
        message: 'API key must be between 10 and 512 characters.',
        httpStatus: 400,
      };
    }

    // Replace existing record for same user + provider if present
    let existingId: string | null = null;
    for (const [id, rec] of this.byokConnections.entries()) {
      if (rec.ownerUserId === input.ownerUserId && rec.providerId === input.providerId) {
        existingId = id;
        break;
      }
    }

    const now = new Date().toISOString();
    const connectionId = existingId ?? `byok_${crypto.randomUUID().slice(0, 12)}`;
    const prior = existingId ? this.byokConnections.get(existingId) : null;

    const record: StoredByokRecord = {
      connectionId,
      ownerUserId: input.ownerUserId,
      providerId: provider.providerId,
      providerType: provider.providerType,
      displayName: provider.displayName,
      selectedModel: trimmedModel,
      customBaseUrl: normalizedCustomUrl,
      keyFingerprintLast4: envelope.keyFingerprintLast4,
      status: 'not_configured',
      lastTestedAt: null,
      lastErrorSummary: null,
      encryptionMode: envelope.encryptionMode,
      persistentAcrossRestarts: envelope.persistentAcrossRestarts,
      secretEnvelope: envelope,
      createdAt: prior?.createdAt ?? now,
      updatedAt: now,
    };

    this.byokConnections.set(connectionId, record);
    const { ownerUserId: _o, secretEnvelope: _s, ...pub } = record;
    return { ok: true, connection: pub };
  }

  async testUserByokConnection(
    ownerUserId: string,
    connectionId: string,
  ): Promise<
    | { ok: true; connection: AiByokConnectionPublic; test: AiTestConnectionResult }
    | { ok: false; code: string; message: string; httpStatus: number }
  > {
    const rec = this.byokConnections.get(connectionId);
    if (!rec || rec.ownerUserId !== ownerUserId) {
      return { ok: false, code: 'BYOK_NOT_FOUND', message: 'Connected provider not found.', httpStatus: 404 };
    }
    const provider = this.providers.get(rec.providerId);
    if (!provider) {
      return { ok: false, code: 'AI_PROVIDER_NOT_FOUND', message: 'Provider no longer exists.', httpStatus: 404 };
    }

    let rawKey: string;
    try {
      rawKey = decryptApiKeySecret(rec.secretEnvelope, `${rec.ownerUserId}:${rec.providerId}`);
    } catch {
      return {
        ok: false,
        code: 'BYOK_DECRYPT_FAILED',
        message: 'Stored credential could not be unlocked. Re-enter and save your API key.',
        httpStatus: 500,
      };
    }

    const adapter = AI_PROVIDER_ADAPTERS[rec.providerType];
    const baseUrl = rec.customBaseUrl ?? provider.apiBaseUrl;
    const test = await adapter.testConnection(
      {
        providerId: rec.providerId,
        providerType: rec.providerType,
        apiBaseUrl: baseUrl,
        model: rec.selectedModel,
        apiKey: rawKey,
        timeoutMs: provider.timeoutMs,
      },
      this.fetchImpl,
    );

    rec.status = test.status;
    rec.lastTestedAt = test.testedAt;
    rec.lastErrorSummary = test.ok ? null : redactSecretsFromText(test.message, [rawKey]);
    rec.updatedAt = test.testedAt;

    this.recordUsage({
      userIdHash: hashOwner(ownerUserId),
      providerId: rec.providerId,
      providerType: rec.providerType,
      model: rec.selectedModel,
      scope: 'system_eval_synthetic',
      outcome: 'test_probe',
      status: test.status,
      latencyMs: test.latencyMs,
      inputTokens: null,
      outputTokens: null,
      byokUsed: true,
      fallbackUsed: false,
    });

    const { ownerUserId: _o, secretEnvelope: _s, ...pub } = rec;
    return { ok: true, connection: pub, test };
  }

  deleteUserByokConnection(ownerUserId: string, connectionId: string): boolean {
    const rec = this.byokConnections.get(connectionId);
    if (!rec || rec.ownerUserId !== ownerUserId) return false;
    this.byokConnections.delete(connectionId);
    return true;
  }

  // ---------------- User AI Preferences & Feedback ----------------

  getUserPreferences(ownerUserId: string): AiUserPreferences {
    const existing = this.userPreferences.get(ownerUserId);
    if (existing) return existing;
    return {
      responseDetailLevel: 'balanced',
      formattingStyle: 'structured_soap',
      preferredTone: 'academic_clinical',
      preferredProviderId: null,
      preferredModel: null,
      allowFallbackWithinApprovedProviders: false,
      preferByokWhenConnected: true,
      updatedAt: new Date().toISOString(),
    };
  }

  updateUserPreferences(
    ownerUserId: string,
    next: Omit<AiUserPreferences, 'updatedAt'>,
  ): AiUserPreferences {
    const saved: AiUserPreferences = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    this.userPreferences.set(ownerUserId, saved);
    return saved;
  }

  resetUserPreferences(ownerUserId: string): AiUserPreferences {
    this.userPreferences.delete(ownerUserId);
    return this.getUserPreferences(ownerUserId);
  }

  recordFeedback(ownerUserId: string, event: AiFeedbackEvent): AiFeedbackStoredEvent {
    const stored: AiFeedbackStoredEvent = {
      feedbackId: `aifb_${crypto.randomUUID().slice(0, 10)}`,
      timestamp: new Date().toISOString(),
      userIdHash: hashOwner(ownerUserId),
      ...event,
    };
    this.feedbackEvents.unshift(stored);
    if (this.feedbackEvents.length > 500) this.feedbackEvents.length = 500;
    return stored;
  }

  // ---------------- Controlled Execution (Gate 0 Locked) ----------------

  /**
   * Executes ONLY non-clinical synthetic requests when explicitly enabled.
   * Rejects any request when gateway is OFF or when clinical scope is requested.
   */
  async runSyntheticRequest(input: {
    userId: string;
    providerId?: string;
    request: AiGenerateRequest;
    allowFallback?: boolean;
  }): Promise<AiGatewayResult> {
    if (!this.controls.gatewayEnabled || !this.controls.syntheticPreviewEnabled) {
      this.recordUsage({
        userIdHash: hashOwner(input.userId),
        providerId: input.providerId ?? 'none',
        providerType: 'google_gemini',
        model: 'blocked',
        scope: input.request.scope,
        outcome: 'blocked_gate_0',
        status: 'gate_locked',
        latencyMs: 0,
        inputTokens: null,
        outputTokens: null,
        byokUsed: false,
        fallbackUsed: false,
      });
      return {
        ok: false,
        providerId: input.providerId ?? 'none',
        providerType: 'google_gemini',
        model: 'blocked',
        status: 'gate_locked',
        errorCode: 'GATE_0_LOCKED',
        message: 'AI generation is locked OFF in this environment under Gate 0 safety policy.',
        retryable: false,
        httpStatus: 403,
        latencyMs: 0,
      };
    }

    const prefs = this.getUserPreferences(input.userId);
    const orderedCandidates = this.resolveApprovedCandidates({
      userId: input.userId,
      scope: input.request.scope,
      requestedProviderId: input.providerId ?? prefs.preferredProviderId ?? undefined,
      allowFallback: input.allowFallback ?? prefs.allowFallbackWithinApprovedProviders,
      preferByok: prefs.preferByokWhenConnected,
    });

    if (orderedCandidates.length === 0) {
      return {
        ok: false,
        providerId: input.providerId ?? 'none',
        providerType: 'google_gemini',
        model: 'none',
        status: 'configuration_incomplete',
        errorCode: 'AI_NO_ENABLED_PROVIDER',
        message: 'No enabled AI provider with valid credentials is available for this scope.',
        retryable: false,
        httpStatus: 503,
        latencyMs: 0,
      };
    }

    let lastFailure: AiGatewayResult | null = null;
    for (let i = 0; i < orderedCandidates.length; i += 1) {
      const candidate = orderedCandidates[i];
      const adapter = AI_PROVIDER_ADAPTERS[candidate.providerType];
      const result = await adapter.generateText(
        {
          providerId: candidate.providerId,
          providerType: candidate.providerType,
          apiBaseUrl: candidate.apiBaseUrl,
          model: candidate.model,
          apiKey: candidate.apiKey,
          timeoutMs: candidate.timeoutMs,
        },
        input.request,
        this.fetchImpl,
      );

      this.recordUsage({
        userIdHash: hashOwner(input.userId),
        providerId: candidate.providerId,
        providerType: candidate.providerType,
        model: candidate.model,
        scope: input.request.scope,
        outcome: result.ok ? 'success' : 'error',
        status: result.ok ? 'connected' : result.status,
        latencyMs: result.latencyMs,
        inputTokens: result.ok ? result.usage.inputTokens : null,
        outputTokens: result.ok ? result.usage.outputTokens : null,
        byokUsed: candidate.byokUsed,
        fallbackUsed: i > 0,
      });

      if (result.ok) {
        return { ...result, usedFallback: i > 0 };
      }
      lastFailure = result;
      if (!result.retryable) break;
    }

    return lastFailure!;
  }

  private resolveApprovedCandidates(params: {
    userId: string;
    scope: AiFeatureScope;
    requestedProviderId?: string;
    allowFallback: boolean;
    preferByok: boolean;
  }): Array<{
    providerId: string;
    providerType: AiProviderConfigPublic['providerType'];
    apiBaseUrl: string;
    model: string;
    apiKey: string;
    timeoutMs: number;
    byokUsed: boolean;
  }> {
    const out: Array<{
      providerId: string;
      providerType: AiProviderConfigPublic['providerType'];
      apiBaseUrl: string;
      model: string;
      apiKey: string;
      timeoutMs: number;
      byokUsed: boolean;
    }> = [];

    const allProviders = this.listProvidersPublic().filter((p) =>
      p.allowedScopes.includes(params.scope),
    );
    const ordered = params.requestedProviderId
      ? [
          ...allProviders.filter((p) => p.providerId === params.requestedProviderId),
          ...(params.allowFallback
            ? allProviders.filter((p) => p.providerId !== params.requestedProviderId && p.allowFallbackFrom)
            : []),
        ]
      : allProviders.filter((p, idx) => idx === 0 || (params.allowFallback && p.allowFallbackFrom));

    for (const p of ordered) {
      if (params.preferByok && this.controls.byokConnectionsAllowed) {
        const byok = Array.from(this.byokConnections.values()).find(
          (b) => b.ownerUserId === params.userId && b.providerId === p.providerId,
        );
        if (byok) {
          try {
            const apiKey = decryptApiKeySecret(byok.secretEnvelope, `${byok.ownerUserId}:${byok.providerId}`);
            out.push({
              providerId: p.providerId,
              providerType: p.providerType,
              apiBaseUrl: byok.customBaseUrl ?? p.apiBaseUrl,
              model: byok.selectedModel,
              apiKey,
              timeoutMs: p.timeoutMs,
              byokUsed: true,
            });
            continue;
          } catch {
            // Skip corrupted BYOK record safely
          }
        }
      }
      if (p.enabled && p.serverEnvVarName) {
        const serverKey = this.getServerKey(p.serverEnvVarName);
        if (serverKey) {
          out.push({
            providerId: p.providerId,
            providerType: p.providerType,
            apiBaseUrl: p.apiBaseUrl,
            model: p.defaultModel,
            apiKey: serverKey,
            timeoutMs: p.timeoutMs,
            byokUsed: false,
          });
        }
      }
    }
    return out;
  }

  getAggregatedMetrics() {
    const total = this.usageLogs.length;
    const errors = this.usageLogs.filter((l) => l.outcome === 'error').length;
    const blockedGate0 = this.usageLogs.filter((l) => l.outcome === 'blocked_gate_0').length;
    const avgLatencyMs =
      total > 0
        ? Math.round(this.usageLogs.reduce((acc, l) => acc + l.latencyMs, 0) / total)
        : 0;
    const byStatus: Partial<Record<AiConnectionStatus, number>> = {};
    for (const l of this.usageLogs) {
      byStatus[l.status] = (byStatus[l.status] ?? 0) + 1;
    }
    return {
      totalRequests: total,
      errorCount: errors,
      blockedGate0Count: blockedGate0,
      avgLatencyMs,
      byStatus,
      totalByokConnections: this.byokConnections.size,
      totalFeedbackEvents: this.feedbackEvents.length,
    };
  }

  private recordUsage(entry: Omit<AiUsageMetadataLog, 'logId' | 'timestamp'>) {
    this.usageLogs.unshift({
      logId: `ailog_${crypto.randomUUID().slice(0, 10)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    });
    if (this.usageLogs.length > 500) this.usageLogs.length = 500;
  }
}
