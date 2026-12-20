import http from 'node:http';
import { performance } from 'node:perf_hooks';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Number(sorted[idx].toFixed(2));
}

describe('Stage 8 — Local /api/v1 Concurrency, Operational Health & Abuse Resilience Benchmark', () => {
  let server: http.Server;
  let baseUrl = '';
  let maintenanceActive = false;
  let dbHealthy = true;

  const syntheticUsers = new Map<string, AuthPrincipal>();
  for (let i = 1; i <= 50; i += 1) {
    const token = `load-token-user-${i}`;
    syntheticUsers.set(token, {
      userId: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      role: i % 2 === 0 ? 'intern' : 'student',
      displayName: `Synthetic Student ${i}`,
    });
  }

  beforeAll(async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: async (token: string) => syntheticUsers.get(token) ?? null,
      defaultPlanTier: 'plus',
      environment: 'staging',
      releaseVersion: '0.1.0-staging',
      rateLimitMax: 45, // Tight per-account window so burst test triggers genuine 429
      rateLimitWindowMs: 60_000,
      maintenanceMode: () => maintenanceActive,
      checkDatabaseReady: async () => dbHealthy,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('handles 50 concurrent synthetic users creating, updating, and generating outputs with 0 cross-user leaks', async () => {
    const latenciesMs: number[] = [];
    const createdByUser = new Map<string, string>();

    const results = await Promise.all(
      Array.from({ length: 50 }, async (_, idx) => {
        const userNum = idx + 1;
        const token = `load-token-user-${userNum}`;
        const headers = {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        };

        // 1. Create case
        const t0 = performance.now();
        const createRes = await fetch(`${baseUrl}/api/v1/cases`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            caseType: 'long',
            title: `Synthetic Load Case #${userNum}`,
          }),
        });
        latenciesMs.push(performance.now() - t0);
        expect(createRes.status).toBe(201);
        const created = (await createRes.json()) as { case: { id: string; version: number } };
        createdByUser.set(token, created.case.id);

        // 2. Put fact (using real template fieldId `exam.vital_bp`)
        const t1 = performance.now();
        const factRes = await fetch(
          `${baseUrl}/api/v1/cases/${created.case.id}/facts/exam.vital_bp`,
          {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              expectedVersion: created.case.version,
              factState: 'present',
              value: `124/${70 + (userNum % 20)}`,
              unit: 'mmHg',
            }),
          },
        );
        latenciesMs.push(performance.now() - t1);
        expect(factRes.status).toBe(200);

        // 3. Generate deterministic outputs
        const t2 = performance.now();
        const outRes = await fetch(`${baseUrl}/api/v1/cases/${created.case.id}/outputs/compose`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ outputType: 'case_sheet' }),
        });
        latenciesMs.push(performance.now() - t2);
        expect(outRes.status).toBe(200);
        const outBody = (await outRes.json()) as {
          outputType: string;
          output: unknown;
        };
        expect(outBody.outputType).toBe('case_sheet');
        expect(outBody.output).toBeDefined();

        // 4. List own cases -> must contain ONLY own case
        const listRes = await fetch(`${baseUrl}/api/v1/cases`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(listRes.status).toBe(200);
        const listBody = (await listRes.json()) as { cases: Array<{ id: string }> };
        expect(listBody.cases.length).toBe(1);
        expect(listBody.cases[0].id).toBe(created.case.id);

        return created.case.id;
      }),
    );

    expect(results.length).toBe(50);

    // Cross-user isolation spot check: user 1 cannot read user 2's case
    const user2CaseId = createdByUser.get('load-token-user-2');
    const crossRes = await fetch(`${baseUrl}/api/v1/cases/${user2CaseId}`, {
      headers: { Authorization: 'Bearer load-token-user-1' },
    });
    expect(crossRes.status).toBe(404);

    const sorted = [...latenciesMs].sort((a, b) => a - b);
    console.log(
      'LOAD_BENCHMARK_50_USERS',
      JSON.stringify({
        totalOperations: latenciesMs.length,
        p50Ms: percentile(sorted, 50),
        p95Ms: percentile(sorted, 95),
        p99Ms: percentile(sorted, 99),
        maxMs: percentile(sorted, 100),
      }),
    );
  });

  it('enforces per-account rate limiting during a 100-request burst without crashing', async () => {
    const token = 'load-token-user-50';
    const statuses = await Promise.all(
      Array.from({ length: 100 }, async () => {
        const res = await fetch(`${baseUrl}/api/v1/cases`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return res.status;
      }),
    );

    const okCount = statuses.filter((s) => s === 200).length;
    const rateLimitedCount = statuses.filter((s) => s === 429).length;
    const error5xxCount = statuses.filter((s) => s >= 500).length;

    console.log(
      'LOAD_BURST_100_REQS',
      JSON.stringify({ okCount, rateLimitedCount, error5xxCount }),
    );

    expect(okCount).toBeGreaterThan(0);
    expect(rateLimitedCount).toBeGreaterThan(0);
    expect(error5xxCount).toBe(0);
  });

  it('verifies operational health (/healthz, /readyz, /api/v1/status), profile, maintenance mode, 400 and 413 guards', async () => {
    // Healthz
    const hz = await fetch(`${baseUrl}/healthz`);
    expect(hz.status).toBe(200);
    expect(((await hz.json()) as { status: string }).status).toBe('ok');

    // Readyz healthy
    const rzOk = await fetch(`${baseUrl}/readyz`);
    expect(rzOk.status).toBe(200);
    expect(((await rzOk.json()) as { status: string }).status).toBe('ready');

    // Readyz degraded (simulated DB outage)
    dbHealthy = false;
    const rzDown = await fetch(`${baseUrl}/readyz`);
    expect(rzDown.status).toBe(503);
    dbHealthy = true;

    // Status
    const st = await fetch(`${baseUrl}/api/v1/status`);
    expect(st.status).toBe(200);
    const stBody = (await st.json()) as {
      aiPolicy: { enabled: boolean; gate: string };
      environment: string;
    };
    expect(stBody.aiPolicy.enabled).toBe(false);
    expect(stBody.aiPolicy.gate).toBe('GATE_0_DISABLED');
    expect(stBody.environment).toBe('staging');

    // Profile GET & PATCH
    const profGet = await fetch(`${baseUrl}/api/v1/profile`, {
      headers: { Authorization: 'Bearer load-token-user-1' },
    });
    expect(profGet.status).toBe(200);

    const profPatch = await fetch(`${baseUrl}/api/v1/profile`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer load-token-user-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ displayName: 'Dr. Synthetic Updated', academicRole: 'intern' }),
    });
    expect(profPatch.status).toBe(200);

    // Malformed JSON -> 400
    const badJson = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer load-token-user-1',
        'Content-Type': 'application/json',
      },
      body: '{"broken": ',
    });
    expect(badJson.status).toBe(400);

    // Oversized payload (> 256 KB) -> 413
    const hugeBody = JSON.stringify({ caseType: 'long', title: 'A'.repeat(300_000) });
    const tooLarge = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer load-token-user-1',
        'Content-Type': 'application/json',
      },
      body: hugeBody,
    });
    expect(tooLarge.status).toBe(413);

    // Maintenance mode -> blocks mutations (503) while keeping read-only /healthz & GET /api/v1/cases available
    maintenanceActive = true;
    const maintWrite = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer load-token-user-2',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ caseType: 'quick', title: 'Should block in maintenance' }),
    });
    expect(maintWrite.status).toBe(503);

    const maintRead = await fetch(`${baseUrl}/api/v1/cases`, {
      headers: { Authorization: 'Bearer load-token-user-2' },
    });
    expect(maintRead.status).toBe(200);
    maintenanceActive = false;
  });
});
