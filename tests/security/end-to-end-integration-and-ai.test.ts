import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, DEPARTMENTS_CATALOGUE } from '@casequill/templates';
import {
  createCaseQuillApiApp,
  type AuthPrincipal,
} from '../../apps/api/src/router.ts';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';
import { validateExternalProviderBaseUrl } from '../../apps/api/src/ai-gateway/url-guard.ts';
import {
  decryptApiKeySecret,
  encryptApiKeySecret,
  redactSecretsFromText,
} from '../../apps/api/src/ai-gateway/crypto-vault.ts';
import {
  anthropicAdapter,
  googleGeminiAdapter,
  openaiAdapter,
} from '../../apps/api/src/ai-gateway/adapters.ts';

const TOKENS: Record<string, AuthPrincipal> = {
  'tok-free-a': { userId: 'usr-free-a', role: 'student', displayName: 'Free Student A', emailVerified: true },
  'tok-paid-b': { userId: 'usr-paid-b', role: 'intern', displayName: 'Paid Intern B', emailVerified: true },
};

const ADMIN_TOKENS: Record<string, AdminPrincipal> = {
  'adm-owner-mfa': {
    userId: 'adm-1',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    mfaVerified: true,
    sessionId: 'sess-adm-1',
  },
  'adm-support': {
    userId: 'adm-2',
    emailMasked: 'su***@casequill.in',
    adminRole: 'support_readonly',
    mfaVerified: true,
    sessionId: 'sess-adm-2',
  },
};

const WEBHOOK_SECRET = 'whsec_test_raw_bytes_hmac_secret_12345';

describe('Master End-to-End Integration, Hardening & Multi-Provider AI Gateway Security Suite', () => {
  let server: http.Server;
  let baseUrl = '';
  let prodServer: http.Server;
  let prodBaseUrl = '';
  let apiHandle: ReturnType<typeof createCaseQuillApiApp>;

  // Track simulated upstream AI calls (zero real network calls!)
  let simulatedMode: 'ok' | '401' | '404' | '429' | 'malformed' | 'timeout' = 'ok';
  const mockAiFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (simulatedMode === 'timeout') {
      throw new Error('AbortError: timed out');
    }
    if (simulatedMode === '401') {
      return new Response(JSON.stringify({ error: { message: 'API key invalid' } }), { status: 401 });
    }
    if (simulatedMode === '404') {
      return new Response(JSON.stringify({ error: { message: 'Model not found' } }), { status: 404 });
    }
    if (simulatedMode === '429') {
      return new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), { status: 429 });
    }
    if (simulatedMode === 'malformed') {
      return new Response('<<<NOT_JSON>>>', { status: 200 });
    }
    if (url.includes('generativelanguage.googleapis.com')) {
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'OK' }] } }],
          usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 2, totalTokenCount: 14 },
        }),
        { status: 200 },
      );
    }
    if (url.includes('api.anthropic.com')) {
      return new Response(
        JSON.stringify({
          content: [{ text: 'OK' }],
          usage: { input_tokens: 10, output_tokens: 2 },
        }),
        { status: 200 },
      );
    }
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: 'OK' } }],
        usage: { prompt_tokens: 11, completion_tokens: 2, total_tokens: 13 },
      }),
      { status: 200 },
    );
  };

  beforeAll(async () => {
    apiHandle = createCaseQuillApiApp({
      verifyToken: (t) => TOKENS[t] ?? null,
      verifyAdminToken: (t) => ADMIN_TOKENS[t] ?? null,
      paymentWebhookSecret: WEBHOOK_SECRET,
      environment: 'staging',
      rateLimitMax: 200,
      aiFetchImpl: mockAiFetch,
      aiGatewayEnabled: false,
    });
    server = http.createServer(apiHandle.app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to bind test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const prodHandle = createCaseQuillApiApp({
      verifyToken: (t) => TOKENS[t] ?? null,
      environment: 'production',
      rateLimitMax: 100,
      aiFetchImpl: mockAiFetch,
    });
    prodServer = http.createServer(prodHandle.app);
    await new Promise<void>((resolve) => prodServer.listen(0, '127.0.0.1', resolve));
    const pAddr = prodServer.address();
    if (!pAddr || typeof pAddr === 'string') throw new Error('Failed to bind prod test server');
    prodBaseUrl = `http://127.0.0.1:${pAddr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((r) => server.close(() => r()));
    await new Promise<void>((r) => prodServer.close(() => r()));
  });

  it('defaults fail-closed to Free tier and blocks self-service Free->Pro escalation', async () => {
    const me = (await (
      await fetch(`${baseUrl}/api/v1/me`, {
        headers: { Authorization: 'Bearer tok-free-a' },
      })
    ).json()) as { plan: { tier: string } };
    expect(me.plan.tier).toBe('free');

    const escalate = await fetch(`${baseUrl}/api/v1/billing/subscription/change-plan`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetPlan: 'pro', interval: 'monthly' }),
    });
    expect(escalate.status).toBe(402);
    const body = (await escalate.json()) as { error: { code: string } };
    expect(body.error.code).toBe('PAID_UPGRADE_REQUIRES_CHECKOUT');

    const afterMe = (await (
      await fetch(`${baseUrl}/api/v1/me`, {
        headers: { Authorization: 'Bearer tok-free-a' },
      })
    ).json()) as { plan: { tier: string } };
    expect(afterMe.plan.tier).toBe('free');

    // Non-destructive downgrade to free remains allowed
    const downgrade = await fetch(`${baseUrl}/api/v1/billing/subscription/change-plan`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetPlan: 'free', interval: 'monthly' }),
    });
    expect(downgrade.status).toBe(200);
  });

  it('verifies payment webhook HMAC strictly against raw bytes including custom whitespace', async () => {
    const rawPayload = '{\n  "eventId": "evt_raw_hmac_001",\n  "provider": "razorpay",\n  "eventType": "payment.captured",\n  "userId": "usr-paid-b",\n  "targetPlan": "plus",\n  "amountInr": 149\n}';
    const sig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawPayload).digest('hex');

    const res = await fetch(`${baseUrl}/api/v1/billing/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': sig,
      },
      body: rawPayload,
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { processed: boolean; entitlement: { planTier: string } };
    expect(json.processed).toBe(true);
    expect(json.entitlement.planTier).toBe('plus');
  });

  it('blocks sandbox payment confirmation unconditionally in production environment', async () => {
    const res = await fetch(`${prodBaseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: 'ord_fake_12345' }),
    });
    expect(res.status).toBe(403);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe('SANDBOX_CHECKOUT_DISABLED');
  });

  it('serves full 20-specialty catalogue (9 published) and preserves exact templateId on create & sync', async () => {
    const deptRes = await fetch(`${baseUrl}/api/v1/departments`);
    expect(deptRes.status).toBe(200);
    const deptJson = (await deptRes.json()) as { departments: Array<{ slug: string; status: string }> };
    expect(deptJson.departments.length).toBe(DEPARTMENTS_CATALOGUE.length);
    expect(deptJson.departments.filter((d) => d.status === 'available').length).toBe(9);

    const surgeryTpl = ALL_TEMPLATES.find((t) => t.departmentSlug === 'general-surgery');
    expect(surgeryTpl).toBeDefined();

    const createdRes = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caseType: surgeryTpl!.caseType,
        templateId: surgeryTpl!.templateId,
        title: 'Synthetic Surgery Parity Check',
      }),
    });
    expect(createdRes.status).toBe(201);
    const createdJson = (await createdRes.json()) as { case: { templateId: string } };
    expect(createdJson.case.templateId).toBe(surgeryTpl!.templateId);

    const obgynTpl = ALL_TEMPLATES.find((t) => t.departmentSlug === 'obstetrics-gynaecology');
    expect(obgynTpl).toBeDefined();
    const syncRes = await fetch(`${baseUrl}/api/v1/sync/operations`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operations: [
          {
            idempotencyKey: 'idem_obgyn_sync_001',
            caseId: 'case_obgyn_sync_001',
            baseVersion: 0,
            operation: 'create_case',
            payload: {
              caseType: obgynTpl!.caseType,
              templateId: obgynTpl!.templateId,
              title: 'Synthetic OBGYN Sync Test',
            },
          },
        ],
      }),
    });
    expect(syncRes.status).toBe(200);
    const fetched = (await (
      await fetch(`${baseUrl}/api/v1/cases/case_obgyn_sync_001`, {
        headers: { Authorization: 'Bearer tok-paid-b' },
      })
    ).json()) as { case: { templateId: string } };
    expect(fetched.case.templateId).toBe(obgynTpl!.templateId);
  });

  it('blocks internal, loopback, HTTP, and cloud metadata hosts on custom AI endpoints', () => {
    expect(validateExternalProviderBaseUrl('https://api.groq.com/openai/v1').valid).toBe(true);
    expect(validateExternalProviderBaseUrl('http://api.openai.com/v1').valid).toBe(false);
    expect(validateExternalProviderBaseUrl('https://127.0.0.1/v1').valid).toBe(false);
    expect(validateExternalProviderBaseUrl('https://localhost:8080/v1').valid).toBe(false);
    expect(validateExternalProviderBaseUrl('https://169.254.169.254/latest/meta-data').valid).toBe(false);
    expect(validateExternalProviderBaseUrl('https://10.0.0.5/v1').valid).toBe(false);
    expect(validateExternalProviderBaseUrl('https://192.168.1.10/v1').valid).toBe(false);
    expect(validateExternalProviderBaseUrl('https://metadata.google.internal/computeMetadata').valid).toBe(false);
  });

  it('encrypts BYOK keys with AES-256-GCM bound to owner AAD, redacts secrets, isolates users, and revokes cleanly', async () => {
    const fakeKey = 'sk-test-synthetic-9876543210-secretvalue';
    const env = encryptApiKeySecret(fakeKey, 'usr-free-a:openai_default');
    expect(env.ciphertextB64).not.toContain(fakeKey);
    expect(env.keyFingerprintLast4).toBe('••••alue');
    expect(decryptApiKeySecret(env, 'usr-free-a:openai_default')).toBe(fakeKey);
    expect(() => decryptApiKeySecret(env, 'usr-paid-b:openai_default')).toThrow();
    expect(redactSecretsFromText(`Auth failed with Bearer ${fakeKey}`)).not.toContain(fakeKey);

    // Save via API
    const saveRes = await fetch(`${baseUrl}/api/v1/ai/byok`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        providerId: 'openai_default',
        apiKey: fakeKey,
        selectedModel: 'gpt-4o-mini',
      }),
    });
    expect(saveRes.status).toBe(201);
    const saveRawText = await saveRes.text();
    expect(saveRawText).not.toContain(fakeKey);
    const saveJson = JSON.parse(saveRawText) as { connection: { connectionId: string; keyFingerprintLast4: string } };
    expect(saveJson.connection.keyFingerprintLast4).toBe('••••alue');

    // Cross-user isolation: User B cannot test or delete User A's key
    const crossTest = await fetch(`${baseUrl}/api/v1/ai/byok/${saveJson.connection.connectionId}/test`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-paid-b' },
    });
    expect(crossTest.status).toBe(404);

    const crossDel = await fetch(`${baseUrl}/api/v1/ai/byok/${saveJson.connection.connectionId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer tok-paid-b' },
    });
    expect(crossDel.status).toBe(404);

    // Owner tests key with normalized mock adapter results
    simulatedMode = 'ok';
    const ownerTestOk = await fetch(`${baseUrl}/api/v1/ai/byok/${saveJson.connection.connectionId}/test`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-free-a' },
    });
    expect(ownerTestOk.status).toBe(200);
    const okJson = (await ownerTestOk.json()) as { test: { ok: boolean; status: string } };
    expect(okJson.test.ok).toBe(true);
    expect(okJson.test.status).toBe('connected');

    // Owner revokes key
    const ownerDel = await fetch(`${baseUrl}/api/v1/ai/byok/${saveJson.connection.connectionId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer tok-free-a' },
    });
    expect(ownerDel.status).toBe(200);
  });

  it('normalizes adapter errors across 401, 404, 429, malformed JSON, and network timeouts', async () => {
    const cfg = {
      providerId: 'google_gemini_default',
      providerType: 'google_gemini' as const,
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: 'gemini-2.5-flash',
      apiKey: 'AIzaTestSyntheticKey123456',
      timeoutMs: 2000,
    };
    const req = {
      systemPrompt: 'OK',
      userPrompt: 'Ping',
      scope: 'system_eval_synthetic' as const,
      containsClinicalPatientData: false as const,
    };

    simulatedMode = '401';
    expect((await googleGeminiAdapter.generateText(cfg, req, mockAiFetch)).ok).toBe(false);
    expect(((await googleGeminiAdapter.generateText(cfg, req, mockAiFetch)) as { status: string }).status).toBe('invalid_api_key');

    simulatedMode = '404';
    expect(((await openaiAdapter.generateText({ ...cfg, providerType: 'openai', apiBaseUrl: 'https://api.openai.com/v1', model: 'bad' }, req, mockAiFetch)) as { status: string }).status).toBe('unsupported_model');

    simulatedMode = '429';
    expect(((await anthropicAdapter.generateText({ ...cfg, providerType: 'anthropic', apiBaseUrl: 'https://api.anthropic.com/v1', model: 'claude-3-5-haiku-latest' }, req, mockAiFetch)) as { status: string }).status).toBe('rate_limited');

    simulatedMode = 'malformed';
    expect(((await googleGeminiAdapter.generateText(cfg, req, mockAiFetch)) as { status: string }).status).toBe('provider_unavailable');

    simulatedMode = 'timeout';
    expect(((await googleGeminiAdapter.generateText(cfg, req, mockAiFetch)) as { status: string }).status).toBe('network_error');

    simulatedMode = 'ok';
  });

  it('enforces Gate 0 hard lock on clinical AI requests and admin AI unlock attempts', async () => {
    const clinicalBlocked = await fetch(`${baseUrl}/api/v1/ai/generate`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        scope: 'synthetic_study_preview',
        prompt: 'Summarize synthetic note',
        containsClinicalPatientData: true,
      }),
    });
    expect(clinicalBlocked.status).toBe(403);

    const syntheticLocked = await fetch(`${baseUrl}/api/v1/ai/generate`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        scope: 'synthetic_study_preview',
        prompt: 'Summarize synthetic note',
        containsClinicalPatientData: false,
      }),
    });
    expect(syntheticLocked.status).toBe(403);

    const adminUnlock = await fetch(`${baseUrl}/api/v1/admin/ai/controls`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer adm-owner-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        clinicalDataAiEnabled: true,
        reason: 'Attempted unauthorized clinical AI unlock',
      }),
    });
    expect(adminUnlock.status).toBe(403);
    const unlockJson = (await adminUnlock.json()) as { error: { code: string } };
    expect(unlockJson.error.code).toBe('GATE_0_LOCKED');

    // Support readonly cannot mutate AI providers
    const rbacDeny = await fetch(`${baseUrl}/api/v1/admin/ai/controls`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer adm-support',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        gatewayEnabled: true,
        reason: 'Support role should be blocked',
      }),
    });
    expect(rbacDeny.status).toBe(403);
  });

  it('includes proposed additive migration 0006 with FORCE RLS on all 5 AI tables and lists 0005 & 0006 in admin database route', async () => {
    const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/0006_ai_gateway_byok_proposed.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    expect(sql).toContain('PROPOSED ONLY — NOT APPLIED');
    const createCount = (sql.match(/CREATE TABLE IF NOT EXISTS/g) ?? []).length;
    const forceRlsCount = (sql.match(/FORCE ROW LEVEL SECURITY/g) ?? []).length;
    expect(createCount).toBe(5);
    expect(forceRlsCount).toBe(5);

    const dbRes = await fetch(`${baseUrl}/api/v1/admin/database`, {
      headers: { Authorization: 'Bearer adm-owner-mfa' },
    });
    expect(dbRes.status).toBe(200);
    const dbJson = (await dbRes.json()) as { migrations: Array<{ file: string }> };
    expect(dbJson.migrations.some((m) => m.file.includes('0005_growth'))).toBe(true);
    expect(dbJson.migrations.some((m) => m.file.includes('0006_ai_gateway'))).toBe(true);
  });
});
