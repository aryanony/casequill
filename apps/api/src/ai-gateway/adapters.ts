/**
 * Standardized Fetch-Based AI Provider Adapters (Backend Only).
 *
 * Supports:
 * - Google Gemini (AI Studio REST API)
 * - OpenAI (Chat Completions REST API)
 * - Anthropic Claude (Messages REST API)
 * - Custom OpenAI-compatible HTTPS endpoints
 *
 * Uses native fetch exclusively so zero third-party AI SDKs are bundled
 * and every provider shares identical timeouts, error normalization, and
 * secret redaction guarantees.
 */

import type { AiConnectionStatus } from '@casequill/schemas';
import { redactSecretsFromText } from './crypto-vault.ts';
import { validateExternalProviderBaseUrl } from './url-guard.ts';
import {
  getRecoveryHintForStatus,
  type AiGatewayResult,
  type AiGenerateRequest,
  type AiProviderAdapter,
  type AiProviderSecretConfig,
  type AiTestConnectionResult,
} from './types.ts';

function classifyHttpError(httpStatus: number, rawBody: string): AiConnectionStatus {
  const lower = rawBody.toLowerCase();
  if (httpStatus === 401) return 'invalid_api_key';
  if (httpStatus === 403) {
    if (lower.includes('api_key') || lower.includes('api key')) return 'invalid_api_key';
    return 'insufficient_permissions';
  }
  if (httpStatus === 404 || (httpStatus === 400 && lower.includes('model'))) {
    return 'unsupported_model';
  }
  if (httpStatus === 429) {
    if (lower.includes('quota') || lower.includes('insufficient_quota') || lower.includes('billing')) {
      return 'quota_exceeded';
    }
    return 'rate_limited';
  }
  if (httpStatus >= 500 && httpStatus <= 599) return 'provider_unavailable';
  if (httpStatus === 400 && (lower.includes('invalid') && lower.includes('key'))) {
    return 'invalid_api_key';
  }
  return 'provider_unavailable';
}

function humanMessageForStatus(status: AiConnectionStatus): string {
  switch (status) {
    case 'invalid_api_key':
      return 'The API key was rejected by the provider.';
    case 'unsupported_model':
      return 'The selected model is not available on this endpoint or account.';
    case 'insufficient_permissions':
      return 'The API key lacks permission for this action or model.';
    case 'rate_limited':
      return 'Provider rate limit reached. Wait briefly and retry.';
    case 'quota_exceeded':
      return 'Provider account quota or credits have been exhausted.';
    case 'provider_unavailable':
      return 'The AI provider returned a temporary error or invalid response.';
    case 'configuration_incomplete':
      return 'Provider configuration is incomplete (check URL, model, and API key).';
    case 'network_error':
      return 'Network timeout or connectivity failure reaching the provider.';
    default:
      return 'Could not connect to the selected AI provider.';
  }
}

async function timedFetch(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function failResult(
  config: AiProviderSecretConfig,
  status: AiConnectionStatus,
  httpStatus: number,
  latencyMs: number,
  customMessage?: string,
): AiGatewayResult {
  const retryable = status === 'rate_limited' || status === 'provider_unavailable' || status === 'network_error';
  return {
    ok: false,
    providerId: config.providerId,
    providerType: config.providerType,
    model: config.model,
    status,
    errorCode: `AI_${status.toUpperCase()}`,
    message: customMessage ? redactSecretsFromText(customMessage, [config.apiKey]) : humanMessageForStatus(status),
    retryable,
    httpStatus,
    latencyMs,
  };
}

function buildTestResultFromGateway(
  config: AiProviderSecretConfig,
  res: AiGatewayResult,
): AiTestConnectionResult {
  const testedAt = new Date().toISOString();
  if (res.ok) {
    return {
      ok: true,
      providerId: config.providerId,
      providerType: config.providerType,
      model: config.model,
      status: 'connected',
      latencyMs: res.latencyMs,
      message: `Connected cleanly to ${config.model}.`,
      recoveryHint: null,
      testedAt,
      mode: 'live_provider_probe',
    };
  }
  return {
    ok: false,
    providerId: config.providerId,
    providerType: config.providerType,
    model: config.model,
    status: res.status,
    latencyMs: res.latencyMs,
    message: res.message,
    recoveryHint: getRecoveryHintForStatus(res.status),
    testedAt,
    mode: 'live_provider_probe',
  };
}

function validateConfigCommon(config: AiProviderSecretConfig): AiGatewayResult | null {
  if (!config.apiKey?.trim() || !config.model?.trim() || !config.apiBaseUrl?.trim()) {
    return failResult(config, 'configuration_incomplete', 400, 0);
  }
  const urlCheck = validateExternalProviderBaseUrl(config.apiBaseUrl);
  if (!urlCheck.valid) {
    return failResult(
      config,
      'configuration_incomplete',
      400,
      0,
      urlCheck.reason ?? 'Invalid provider HTTPS endpoint.',
    );
  }
  return null;
}

const SYNTHETIC_PING_REQUEST: AiGenerateRequest = {
  systemPrompt: 'Respond with the single word OK.',
  userPrompt: 'Connection check (no patient or user data).',
  maxOutputTokens: 16,
  temperature: 0,
  scope: 'system_eval_synthetic',
  containsClinicalPatientData: false,
};

export const googleGeminiAdapter: AiProviderAdapter = {
  providerType: 'google_gemini',
  async testConnection(config, fetchImpl = globalThis.fetch) {
    const res = await this.generateText(config, SYNTHETIC_PING_REQUEST, fetchImpl);
    return buildTestResultFromGateway(config, res);
  },
  async generateText(config, request, fetchImpl = globalThis.fetch) {
    const invalid = validateConfigCommon(config);
    if (invalid) return invalid;
    const base = config.apiBaseUrl.replace(/\/+$/, '');
    const url = `${base}/models/${encodeURIComponent(config.model)}:generateContent`;
    const started = Date.now();
    try {
      const response = await timedFetch(
        fetchImpl,
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': config.apiKey.trim(),
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: request.systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: request.userPrompt }] }],
            generationConfig: {
              maxOutputTokens: request.maxOutputTokens ?? 512,
              temperature: request.temperature ?? 0.2,
            },
          }),
        },
        config.timeoutMs,
      );
      const latencyMs = Date.now() - started;
      const rawText = await response.text();
      if (!response.ok) {
        const st = classifyHttpError(response.status, rawText);
        return failResult(config, st, response.status, latencyMs);
      }
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return failResult(config, 'provider_unavailable', 502, latencyMs, 'Provider returned malformed JSON.');
      }
      const candidates = Array.isArray(data.candidates) ? (data.candidates as Array<Record<string, unknown>>) : [];
      const firstContent = candidates[0]?.content as Record<string, unknown> | undefined;
      const parts = Array.isArray(firstContent?.parts) ? (firstContent.parts as Array<Record<string, unknown>>) : [];
      const text = parts
        .map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim();
      const usageMeta = data.usageMetadata as Record<string, unknown> | undefined;
      return {
        ok: true,
        providerId: config.providerId,
        providerType: 'google_gemini',
        model: config.model,
        text,
        latencyMs,
        usage: {
          inputTokens: typeof usageMeta?.promptTokenCount === 'number' ? usageMeta.promptTokenCount : null,
          outputTokens: typeof usageMeta?.candidatesTokenCount === 'number' ? usageMeta.candidatesTokenCount : null,
          totalTokens: typeof usageMeta?.totalTokenCount === 'number' ? usageMeta.totalTokenCount : null,
        },
        usedFallback: false,
      };
    } catch {
      return failResult(config, 'network_error', 504, Date.now() - started);
    }
  },
};

function makeOpenAiStyleAdapter(
  providerType: 'openai' | 'openai_compatible',
): AiProviderAdapter {
  return {
    providerType,
    async testConnection(config, fetchImpl = globalThis.fetch) {
      const res = await this.generateText(config, SYNTHETIC_PING_REQUEST, fetchImpl);
      return buildTestResultFromGateway(config, res);
    },
    async generateText(config, request, fetchImpl = globalThis.fetch) {
      const invalid = validateConfigCommon(config);
      if (invalid) return invalid;
      const base = config.apiBaseUrl.replace(/\/+$/, '');
      const url = `${base}/chat/completions`;
      const started = Date.now();
      try {
        const response = await timedFetch(
          fetchImpl,
          url,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.apiKey.trim()}`,
            },
            body: JSON.stringify({
              model: config.model,
              max_tokens: request.maxOutputTokens ?? 512,
              temperature: request.temperature ?? 0.2,
              messages: [
                { role: 'system', content: request.systemPrompt },
                { role: 'user', content: request.userPrompt },
              ],
            }),
          },
          config.timeoutMs,
        );
        const latencyMs = Date.now() - started;
        const rawText = await response.text();
        if (!response.ok) {
          const st = classifyHttpError(response.status, rawText);
          return failResult(config, st, response.status, latencyMs);
        }
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          return failResult(config, 'provider_unavailable', 502, latencyMs, 'Provider returned malformed JSON.');
        }
        const choices = Array.isArray(data.choices) ? (data.choices as Array<Record<string, unknown>>) : [];
        const msg = choices[0]?.message as Record<string, unknown> | undefined;
        const text = typeof msg?.content === 'string' ? msg.content.trim() : '';
        const usage = data.usage as Record<string, unknown> | undefined;
        return {
          ok: true,
          providerId: config.providerId,
          providerType,
          model: config.model,
          text,
          latencyMs,
          usage: {
            inputTokens: typeof usage?.prompt_tokens === 'number' ? usage.prompt_tokens : null,
            outputTokens: typeof usage?.completion_tokens === 'number' ? usage.completion_tokens : null,
            totalTokens: typeof usage?.total_tokens === 'number' ? usage.total_tokens : null,
          },
          usedFallback: false,
        };
      } catch {
        return failResult(config, 'network_error', 504, Date.now() - started);
      }
    },
  };
}

export const openaiAdapter = makeOpenAiStyleAdapter('openai');
export const openaiCompatibleAdapter = makeOpenAiStyleAdapter('openai_compatible');

export const anthropicAdapter: AiProviderAdapter = {
  providerType: 'anthropic',
  async testConnection(config, fetchImpl = globalThis.fetch) {
    const res = await this.generateText(config, SYNTHETIC_PING_REQUEST, fetchImpl);
    return buildTestResultFromGateway(config, res);
  },
  async generateText(config, request, fetchImpl = globalThis.fetch) {
    const invalid = validateConfigCommon(config);
    if (invalid) return invalid;
    const base = config.apiBaseUrl.replace(/\/+$/, '');
    const url = `${base}/messages`;
    const started = Date.now();
    try {
      const response = await timedFetch(
        fetchImpl,
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': config.apiKey.trim(),
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: config.model,
            max_tokens: request.maxOutputTokens ?? 512,
            temperature: request.temperature ?? 0.2,
            system: request.systemPrompt,
            messages: [{ role: 'user', content: request.userPrompt }],
          }),
        },
        config.timeoutMs,
      );
      const latencyMs = Date.now() - started;
      const rawText = await response.text();
      if (!response.ok) {
        const st = classifyHttpError(response.status, rawText);
        return failResult(config, st, response.status, latencyMs);
      }
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return failResult(config, 'provider_unavailable', 502, latencyMs, 'Provider returned malformed JSON.');
      }
      const content = Array.isArray(data.content) ? (data.content as Array<Record<string, unknown>>) : [];
      const text = content
        .map((c) => (typeof c.text === 'string' ? c.text : ''))
        .join('')
        .trim();
      const usage = data.usage as Record<string, unknown> | undefined;
      const inputTokens = typeof usage?.input_tokens === 'number' ? usage.input_tokens : null;
      const outputTokens = typeof usage?.output_tokens === 'number' ? usage.output_tokens : null;
      return {
        ok: true,
        providerId: config.providerId,
        providerType: 'anthropic',
        model: config.model,
        text,
        latencyMs,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens:
            inputTokens !== null && outputTokens !== null ? inputTokens + outputTokens : null,
        },
        usedFallback: false,
      };
    } catch {
      return failResult(config, 'network_error', 504, Date.now() - started);
    }
  },
};

export const AI_PROVIDER_ADAPTERS = {
  google_gemini: googleGeminiAdapter,
  openai: openaiAdapter,
  anthropic: anthropicAdapter,
  openai_compatible: openaiCompatibleAdapter,
} as const satisfies Record<string, AiProviderAdapter>;
