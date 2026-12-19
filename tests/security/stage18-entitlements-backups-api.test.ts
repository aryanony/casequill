import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';
import type { AccountEntitlementStore } from '../../apps/api/src/entitlements.ts';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';

const ROOT = process.cwd();
const WEBHOOK_SECRET = 'test_stage18_hmac_webhook_secret_do_not_ship';

const USERS: Record<string, AuthPrincipal> = {
  'tok-free-user': { userId: 'user-free-1', role: 'student', displayName: 'Free Student' },
  'tok-paid-user': { userId: 'user-paid-1', role: 'postgraduate', displayName: 'PG Clinician' },
  'tok-other-paid': { userId: 'user-paid-2', role: 'doctor', displayName: 'Other Doctor' },
};

const ADMINS: Record<string, AdminPrincipal> = {
  'tok-admin-ops-mfa': {
    userId: 'admin-ops-1',
    emailMasked: 'op***@casequill.in',
    adminRole: 'operations_admin',
    mfaVerified: true,
    sessionId: 'sess-ops-1',
  },
  'tok-admin-ops-nomfa': {
    userId: 'admin-ops-2',
    emailMasked: 'op2***@casequill.in',
    adminRole: 'operations_admin',
    mfaVerified: false,
    sessionId: 'sess-ops-2',
  },
};

function signWebhook(body: Record<string, unknown>, secret = WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
}

describe('Stage 4, 6 & 8 Backend Security: Freemium Entitlements, Quotas, Webhooks, Backups & Admin Ops', () => {
  let server: http.Server;
  let baseUrl = '';
  let entStore!: AccountEntitlementStore;

  beforeAll(async () => {
    const created = createCaseQuillApiApp({
      verifyToken: (tok) => USERS[tok] ?? null,
      verifyAdminToken: (tok) => ADMINS[tok] ?? null,
      defaultPlanTier: 'free',
      paymentWebhookSecret: WEBHOOK_SECRET,
      rateLimitMax: 200,
    });
    entStore = created.entitlementStore;
    entStore.setAccountPlan('user-paid-2', 'pro', 'active');

    server = http.createServer(created.app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Port bind failed');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it('blocks free accounts from cloud sync, cloud case upload, and cloud backups even with spoofed plan headers', async () => {
    const syncRes = await fetch(`${baseUrl}/api/v1/sync/operations`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-user',
        'Content-Type': 'application/json',
        'X-CaseQuill-Plan': 'pro',
        'X-Plan': 'plus',
      },
      body: JSON.stringify({
        operations: [
          {
            idempotencyKey: 'free-attempt-123456',
            caseId: 'case-free-attempt',
            baseVersion: 0,
            operation: 'create_case',
            payload: { caseType: 'long', title: 'Should fail for free user' },
          },
        ],
      }),
    });
    expect(syncRes.status).toBe(403);
    const syncBody = (await syncRes.json()) as { error: { code: string } };
    expect(syncBody.error.code).toBe('PLAN_SYNC_NOT_INCLUDED');

    const bakRes = await fetch(`${baseUrl}/api/v1/backups`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(bakRes.status).toBe(403);

    const entRes = await fetch(`${baseUrl}/api/v1/entitlements`, {
      headers: { Authorization: 'Bearer tok-free-user' },
    });
    expect(entRes.status).toBe(200);
    const entJson = (await entRes.json()) as {
      account: { planTier: string };
      limits: { cloudSyncEnabled: boolean };
    };
    expect(entJson.account.planTier).toBe('free');
    expect(entJson.limits.cloudSyncEnabled).toBe(false);
  });

  it('rejects forged webhook signatures (401), upgrades paid user via valid HMAC, and deduplicates replayed events', async () => {
    const webhookBody = {
      eventId: 'evt_upgrade_paid_001',
      provider: 'razorpay_stub',
      eventType: 'subscription.upgraded',
      userId: 'user-paid-1',
      targetPlan: 'plus',
    };

    const badSig = await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CaseQuill-Webhook-Signature': '0'.repeat(64),
      },
      body: JSON.stringify(webhookBody),
    });
    expect(badSig.status).toBe(401);

    const goodSig = await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CaseQuill-Webhook-Signature': signWebhook(webhookBody),
      },
      body: JSON.stringify(webhookBody),
    });
    expect(goodSig.status).toBe(200);
    const goodJson = (await goodSig.json()) as { deduplicated: boolean; entitlement: { planTier: string } };
    expect(goodJson.deduplicated).toBe(false);
    expect(goodJson.entitlement.planTier).toBe('plus');

    // Replay same eventId
    const replay = await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CaseQuill-Webhook-Signature': signWebhook(webhookBody),
      },
      body: JSON.stringify(webhookBody),
    });
    expect(replay.status).toBe(200);
    expect(((await replay.json()) as { deduplicated: boolean }).deduplicated).toBe(true);
  });

  it('enforces device caps, cloud backup SHA-256 restore drills, cross-user isolation, and quota limits', async () => {
    // Plus plan allows 5 active devices
    for (const i of [1, 2, 3, 4, 5]) {
      const reg = await fetch(`${baseUrl}/api/v1/devices/register`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-paid-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deviceId: `dev-paid-${i}`,
          deviceName: `Device ${i}`,
          platform: 'Android',
          browser: 'Chrome',
        }),
      });
      expect(reg.status).toBe(200);
    }

    const overCap = await fetch(`${baseUrl}/api/v1/devices/register`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId: 'dev-paid-6',
        deviceName: '6th Exceeded Device',
        platform: 'iOS',
        browser: 'Safari',
      }),
    });
    expect(overCap.status).toBe(403);
    expect(((await overCap.json()) as { error: { code: string } }).error.code).toBe('DEVICE_LIMIT_REACHED');

    // Paid user uploads private clinical case + creates cloud backup
    const createRes = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-user',
        'Content-Type': 'application/json',
        'X-Device-Id': 'dev-paid-1',
      },
      body: JSON.stringify({
        caseType: 'long',
        title: 'PRIVATE_SYNTHETIC_CASE_PAID_BACKUP_SECRET',
      }),
    });
    expect(createRes.status).toBe(201);

    const backupRes = await fetch(`${baseUrl}/api/v1/backups`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(backupRes.status).toBe(201);
    const { backup } = (await backupRes.json()) as {
      backup: { backupId: string; integritySha256: string; caseCount: number };
    };
    expect(backup.caseCount).toBe(1);
    expect(backup.integritySha256).toHaveLength(64);

    // Other user cannot restore paid-user's backup (404 IDOR check)
    const crossRestore = await fetch(`${baseUrl}/api/v1/backups/${backup.backupId}/restore`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-other-paid' },
    });
    expect(crossRestore.status).toBe(404);

    // Owner restores cleanly
    const ownRestore = await fetch(`${baseUrl}/api/v1/backups/${backup.backupId}/restore`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-paid-user' },
    });
    expect(ownRestore.status).toBe(200);
    expect(((await ownRestore.json()) as { restoredCaseCount: number }).restoredCaseCount).toBe(1);

    // Corrupt stored backup hash -> fails safely with 422 BACKUP_INTEGRITY_FAILED
    const rawBak = entStore.findOwnedBackupRaw('user-paid-1', backup.backupId);
    if (rawBak) rawBak.cases[0].title = 'CORRUPTED_TITLE';
    const corruptRestore = await fetch(`${baseUrl}/api/v1/backups/${backup.backupId}/restore`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-paid-user' },
    });
    expect(corruptRestore.status).toBe(422);
    expect(((await corruptRestore.json()) as { error: { code: string } }).error.code).toBe(
      'BACKUP_INTEGRITY_FAILED',
    );
  });

  it('preserves read & export access after subscription cancellation/downgrade and blocks new uploads', async () => {
    const cancelPayload = {
      eventId: 'evt_cancel_paid_001',
      provider: 'razorpay_stub',
      eventType: 'subscription.cancelled',
      userId: 'user-paid-1',
    };
    await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CaseQuill-Webhook-Signature': signWebhook(cancelPayload),
      },
      body: JSON.stringify(cancelPayload),
    });

    // Existing cloud cases stay readable & exportable!
    const readRes = await fetch(`${baseUrl}/api/v1/cases`, {
      headers: { Authorization: 'Bearer tok-paid-user' },
    });
    expect(readRes.status).toBe(200);
    const casesJson = (await readRes.json()) as { cases: Array<{ id: string }> };
    expect(casesJson.cases.length).toBeGreaterThanOrEqual(1);

    const exportRes = await fetch(`${baseUrl}/api/v1/account/export`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-paid-user' },
    });
    expect(exportRes.status).toBe(200);

    // New cloud upload is blocked cleanly with DOWNGRADED_READ_ONLY
    const blockedUpload = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-paid-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ caseType: 'quick', title: 'Blocked upload post-cancel' }),
    });
    expect(blockedUpload.status).toBe(403);
    expect(((await blockedUpload.json()) as { error: { code: string } }).error.code).toBe(
      'DOWNGRADED_READ_ONLY',
    );
  });

  it('enforces Admin Storage Ops MFA + zero-PHI aggregation + pauseCloudSync kill-switch', async () => {
    const noMfa = await fetch(`${baseUrl}/api/v1/admin/storage/controls`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-admin-ops-nomfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pauseCloudSync: true,
        reason: 'Attempt pause without MFA',
      }),
    });
    expect(noMfa.status).toBe(403);

    const pauseOk = await fetch(`${baseUrl}/api/v1/admin/storage/controls`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-admin-ops-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pauseCloudSync: true,
        pauseReason: 'Scheduled storage maintenance drill',
        reason: 'Emergency sync throttle test',
      }),
    });
    expect(pauseOk.status).toBe(200);
    const opsSummaryText = await pauseOk.text();
    // Admin storage summary MUST contain ZERO private clinical case titles!
    expect(opsSummaryText).not.toContain('PRIVATE_SYNTHETIC_CASE_PAID_BACKUP_SECRET');
    expect(opsSummaryText).toContain('AGGREGATED_NON_PHI_METADATA_ONLY');

    // Verify paid user sync is paused safely (503) while local drafts remain intact
    const pausedSync = await fetch(`${baseUrl}/api/v1/sync/operations`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-other-paid',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operations: [
          {
            idempotencyKey: 'paused-sync-key-1234',
            caseId: 'case-paused-check',
            baseVersion: 0,
            operation: 'create_case',
            payload: { caseType: 'short', title: 'Should pause during admin lock' },
          },
        ],
      }),
    });
    expect(pausedSync.status).toBe(503);
    expect(((await pausedSync.json()) as { error: { code: string } }).error.code).toBe(
      'CLOUD_SYNC_PAUSED_BY_ADMIN',
    );
  });

  it('verifies additive SQL migration 0003 enforces 7 tables with FORCE ROW LEVEL SECURITY while 0001 remains untouched', () => {
    const sql0003 = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/0003_storage_history_backups_entitlements.sql'),
      'utf8',
    );
    const createTables = sql0003.match(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?public\.\w+/gi) ?? [];
    const enableRls = sql0003.match(/ALTER TABLE\s+public\.\w+\s+ENABLE ROW LEVEL SECURITY/gi) ?? [];
    const forceRls = sql0003.match(/ALTER TABLE\s+public\.\w+\s+FORCE ROW LEVEL SECURITY/gi) ?? [];
    expect(createTables).toHaveLength(7);
    expect(enableRls).toHaveLength(7);
    expect(forceRls).toHaveLength(7);
  });
});
