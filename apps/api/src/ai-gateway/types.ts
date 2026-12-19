/**
 * Multi-Provider AI Gateway — Core Contracts, Model Catalog & Error Taxonomy.
 *
 * Security & Governance:
 * - Zero provider SDK imports bundled anywhere in frontend or backend.
 * - Clinical case transmission remains hard-locked OFF under Gate 0 (D-04).
 * - Public DTOs never expose raw API keys or encrypted ciphertexts.
 */

import type {
  AiConnectionStatus,
  AiFeatureScope,
  AiProviderConfigPublic,
  AiProviderType,
} from '@casequill/schemas';

export interface AiProviderSecretConfig {
  providerId: string;
  providerType: AiProviderType;
  apiBaseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
}

export interface AiGenerateRequest {
  systemPrompt: string;
  userPrompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  /** Strictly enforced: callers must mark synthetic/non-clinical scope. */
  scope: AiFeatureScope;
  containsClinicalPatientData: false;
}

export interface AiNormalizedResult {
  ok: true;
  providerId: string;
  providerType: AiProviderType;
  model: string;
  text: string;
  latencyMs: number;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
  };
  usedFallback: boolean;
}

export interface AiNormalizedFailure {
  ok: false;
  providerId: string;
  providerType: AiProviderType;
  model: string;
  status: AiConnectionStatus;
  errorCode: string;
  message: string;
  retryable: boolean;
  httpStatus: number;
  latencyMs: number;
}

export type AiGatewayResult = AiNormalizedResult | AiNormalizedFailure;

export interface AiTestConnectionResult {
  ok: boolean;
  providerId: string;
  providerType: AiProviderType;
  model: string;
  status: AiConnectionStatus;
  latencyMs: number;
  message: string;
  recoveryHint: string | null;
  testedAt: string;
  mode: 'live_provider_probe' | 'blocked_configuration' | 'blocked_gate_0' | 'simulated_mock';
}

export interface AiProviderAdapter {
  readonly providerType: AiProviderType;
  testConnection(
    config: AiProviderSecretConfig,
    fetchImpl?: typeof fetch,
  ): Promise<AiTestConnectionResult>;
  generateText(
    config: AiProviderSecretConfig,
    request: AiGenerateRequest,
    fetchImpl?: typeof fetch,
  ): Promise<AiGatewayResult>;
}

export interface AiPromptTemplateRecord {
  promptId: string;
  version: string;
  scope: AiFeatureScope;
  description: string;
  syntheticOnly: true;
  active: boolean;
  systemTemplate: string;
}

export interface AiUsageMetadataLog {
  logId: string;
  timestamp: string;
  userIdHash: string | null;
  providerId: string;
  providerType: AiProviderType;
  model: string;
  scope: AiFeatureScope;
  outcome: 'success' | 'error' | 'blocked_gate_0' | 'test_probe';
  status: AiConnectionStatus;
  latencyMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  byokUsed: boolean;
  fallbackUsed: boolean;
}

export interface AiFeedbackStoredEvent {
  feedbackId: string;
  timestamp: string;
  userIdHash: string;
  providerId: string;
  model: string;
  scope: AiFeatureScope;
  rating: 'helpful' | 'needs_improvement' | 'unsafe_or_inaccurate';
  reasonCode: 'tone' | 'length' | 'formatting' | 'clarity' | 'speed' | 'other_non_clinical';
}

export interface AiGlobalControls {
  /** Global master switch from server env CASEQUILL_AI_ENABLED (default false). */
  gatewayEnabled: boolean;
  /** Permanently locked OFF under Gate 0 legal & clinical safety rules (D-04). */
  clinicalDataAiEnabled: false;
  /** Optional allowlist for non-clinical synthetic/preview demos when gatewayEnabled is true. */
  syntheticPreviewEnabled: boolean;
  byokConnectionsAllowed: boolean;
  updatedAt: string;
}

export function buildDefaultProviderConfigs(
  probeEnv: (name: string) => boolean,
): AiProviderConfigPublic[] {
  const now = new Date().toISOString();
  return [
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
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ['synthetic_study_preview', 'onboarding_help_preview', 'system_eval_synthetic'],
      serverEnvVarName: 'GEMINI_API_KEY',
      serverKeyConfigured: probeEnv('GEMINI_API_KEY'),
      byokAllowed: true,
      officialDocsUrl: 'https://ai.google.dev/gemini-api/docs',
      apiKeyPortalUrl: 'https://aistudio.google.com/apikey',
      keyFormatHint: 'Google AI Studio API key (starts with AIza...)',
      billingResponsibilityNotice:
        'Requests using your own key count against your Google AI Studio quota and billing tier, not CaseQuill.',
      lastTestedAt: null,
      lastTestStatus: 'not_configured',
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now,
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
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ['synthetic_study_preview', 'onboarding_help_preview'],
      serverEnvVarName: 'OPENAI_API_KEY',
      serverKeyConfigured: probeEnv('OPENAI_API_KEY'),
      byokAllowed: true,
      officialDocsUrl: 'https://platform.openai.com/docs/overview',
      apiKeyPortalUrl: 'https://platform.openai.com/api-keys',
      keyFormatHint: 'OpenAI API key (starts with sk-...)',
      billingResponsibilityNotice:
        'Requests using your own key are billed directly by OpenAI under your API account limits.',
      lastTestedAt: null,
      lastTestStatus: 'not_configured',
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now,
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
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ['synthetic_study_preview', 'template_formatting_preview'],
      serverEnvVarName: 'ANTHROPIC_API_KEY',
      serverKeyConfigured: probeEnv('ANTHROPIC_API_KEY'),
      byokAllowed: true,
      officialDocsUrl: 'https://docs.anthropic.com/en/api/getting-started',
      apiKeyPortalUrl: 'https://console.anthropic.com/settings/keys',
      keyFormatHint: 'Anthropic API key (starts with sk-ant-...)',
      billingResponsibilityNotice:
        'Requests using your own key are billed directly by Anthropic according to your workspace quota.',
      lastTestedAt: null,
      lastTestStatus: 'not_configured',
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now,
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
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ['synthetic_study_preview'],
      serverEnvVarName: null,
      serverKeyConfigured: false,
      byokAllowed: true,
      officialDocsUrl: 'https://platform.openai.com/docs/api-reference/chat',
      apiKeyPortalUrl: 'https://console.groq.com/keys',
      keyFormatHint: 'HTTPS base URL + bearer API key from your provider',
      billingResponsibilityNotice:
        'Only public HTTPS endpoints are permitted. Usage and data handling follow the custom provider you select.',
      lastTestedAt: null,
      lastTestStatus: 'not_configured',
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now,
    },
  ];
}

export function getRecoveryHintForStatus(status: AiConnectionStatus): string | null {
  switch (status) {
    case 'invalid_api_key':
      return 'Double-check that the key was copied completely without leading/trailing spaces and has not been revoked.';
    case 'unsupported_model':
      return 'Select one of the models currently enabled for your API account tier.';
    case 'insufficient_permissions':
      return 'Verify your API key has permission to invoke generative text endpoints in the provider console.';
    case 'rate_limited':
      return 'Wait a short moment and retry, or check your provider rate-limit settings.';
    case 'quota_exceeded':
      return 'Your provider account quota or billing balance is exhausted. Check your provider dashboard.';
    case 'provider_unavailable':
      return 'The upstream provider is temporarily unavailable. Try again shortly or pick another approved provider.';
    case 'configuration_incomplete':
      return 'Provide a valid HTTPS base URL, model identifier, and non-empty API key before testing.';
    case 'network_error':
      return 'Check network connectivity and confirm the endpoint URL is publicly reachable over HTTPS.';
    case 'gate_locked':
      return 'Clinical case AI remains locked OFF under Gate 0 safety rules until legal and evaluation sign-offs complete.';
    default:
      return null;
  }
}
