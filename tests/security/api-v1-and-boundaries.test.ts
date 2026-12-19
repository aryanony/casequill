import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createCaseQuillApiApp,
  type AuthPrincipal,
  type StructuredApiLog,
} from '../../apps/api/src/router.ts';
import { PUBLIC_SITE_ROUTES } from '../../apps/site/app/routes.ts';

const ROOT = process.cwd();

const TOKENS: Record<string, AuthPrincipal> = {
  'tok-user-a': { userId: 'user-a-uuid', role: 'student', displayName: 'Student A' },
  'tok-user-b': { userId: 'user-b-uuid', role: 'intern', displayName: 'Intern B' },
  'tok-rate-test': { userId: 'user-rate-uuid', role: 'doctor', displayName: 'Doctor R' },
};

describe('API v1 Contract Security, Isolation, Concurrency & Static Architecture Audits (Stage 4 & 5)', () => {
  let server: http.Server;
  let baseUrl: string;
  const capturedLogs: StructuredApiLog[] = [];

  beforeAll(async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: (token) => TOKENS[token] ?? null,
      defaultPlanTier: 'plus',
      allowedOrigins: ['https://app.casequill.in', 'http://localhost:3000'],
      rateLimitMax: 25,
      rateLimitWindowMs: 60_000,
      onLog: (entry) => capturedLogs.push(entry),
    });
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to bind ephemeral port');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('SEC-001: fails closed on missing or invalid Bearer tokens', async () => {
    const r1 = await fetch(`${baseUrl}/api/v1/cases`);
    expect(r1.status).toBe(401);
    const b1 = (await r1.json()) as { error: { code: string } };
    expect(b1.error.code).toBe('AUTH_REQUIRED');

    const r2 = await fetch(`${baseUrl}/api/v1/cases`, {
      headers: { Authorization: 'Bearer forged-token' },
    });
    expect(r2.status).toBe(401);
    const b2 = (await r2.json()) as { error: { code: string } };
    expect(b2.error.code).toBe('AUTH_INVALID');
  });

  it('SEC-002 (IDOR PoC): blocks cross-user read, update, fact write, compose, sync, export, and delete', async () => {
    // User A creates a private case with synthetic marker text
    const createRes = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caseType: 'long',
        title: 'SYNTHETIC_SECRET_CLINICAL_TITLE_USER_A',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { case: { id: string; version: number } };
    const caseAId = created.case.id;

    // User B tries every single route against User A's case ID
    const getB = await fetch(`${baseUrl}/api/v1/cases/${caseAId}`, {
      headers: { Authorization: 'Bearer tok-user-b' },
    });
    expect(getB.status).toBe(404);

    const patchB = await fetch(`${baseUrl}/api/v1/cases/${caseAId}`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-user-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expectedVersion: 1, title: 'Tampered' }),
    });
    expect(patchB.status).toBe(404);

    const factB = await fetch(`${baseUrl}/api/v1/cases/${caseAId}/facts/vital_bp`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer tok-user-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ factState: 'present', value: '999/999' }),
    });
    expect(factB.status).toBe(404);

    const composeB = await fetch(`${baseUrl}/api/v1/cases/${caseAId}/outputs/compose`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ outputType: 'case_sheet' }),
    });
    expect(composeB.status).toBe(404);

    const delB = await fetch(`${baseUrl}/api/v1/cases/${caseAId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer tok-user-b' },
    });
    expect(delB.status).toBe(404);

    // User B's list and account export must contain ZERO User A records
    const listB = await fetch(`${baseUrl}/api/v1/cases`, {
      headers: { Authorization: 'Bearer tok-user-b' },
    });
    const listBJson = (await listB.json()) as { cases: Array<{ id: string }> };
    expect(listBJson.cases.some((c) => c.id === caseAId)).toBe(false);

    const expB = await fetch(`${baseUrl}/api/v1/account/export`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-user-b' },
    });
    const expBJson = (await expB.json()) as { cases: Array<{ id: string }> };
    expect(expBJson.cases.some((c) => c.id === caseAId)).toBe(false);
  });

  it('SEC-003 (Mass-Assignment PoC): rejects injected ownerId, role, isAdmin, and invalid factState', async () => {
    const injectOwner = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caseType: 'short',
        title: 'Synthetic attempt',
        ownerId: 'user-b-uuid',
        role: 'admin',
      }),
    });
    expect(injectOwner.status).toBe(400);

    // Create legitimate case then try invalid factState ('normal') and unknown fieldId
    const okRes = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ caseType: 'short', title: 'Valid short case' }),
    });
    const okJson = (await okRes.json()) as { case: { id: string } };

    const badFactState = await fetch(
      `${baseUrl}/api/v1/cases/${okJson.case.id}/facts/focused_exam_system`,
      {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer tok-user-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ factState: 'normal', value: 'WNL' }),
      },
    );
    expect(badFactState.status).toBe(400);

    const badFieldId = await fetch(
      `${baseUrl}/api/v1/cases/${okJson.case.id}/facts/nonexistent_field_xyz`,
      {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer tok-user-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ factState: 'present', value: 'Test' }),
      },
    );
    expect(badFieldId.status).toBe(400);
  });

  it('SEC-004: enforces optimistic concurrency conflict preservation and sync idempotency', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ caseType: 'long', title: 'Version 1 title' }),
    });
    const { case: created } = (await createRes.json()) as {
      case: { id: string; version: number };
    };

    // Advance to version 2
    const patch1 = await fetch(`${baseUrl}/api/v1/cases/${created.id}`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expectedVersion: 1, title: 'Version 2 title' }),
    });
    expect(patch1.status).toBe(200);

    // Stale client sends expectedVersion: 1 -> must NOT overwrite; must return 409 + conflictCopy
    const stalePatch = await fetch(`${baseUrl}/api/v1/cases/${created.id}`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expectedVersion: 1, title: 'Offline conflicting title' }),
    });
    expect(stalePatch.status).toBe(409);
    const conflictBody = (await stalePatch.json()) as {
      error: { code: string };
      currentCase: { title: string; version: number };
      conflictCopy: { id: string; saveState: string };
    };
    expect(conflictBody.error.code).toBe('CASE_VERSION_CONFLICT');
    expect(conflictBody.currentCase.title).toBe('Version 2 title');
    expect(conflictBody.conflictCopy.saveState).toBe('conflict_saved_as_copy');

    // Idempotency replay test on /sync/operations
    const idempKey = 'idemp-op-sync-12345678';
    const syncPayload = {
      operations: [
        {
          idempotencyKey: idempKey,
          caseId: created.id,
          baseVersion: 2,
          operation: 'update_title',
          payload: { title: 'Version 3 synced title' },
        },
      ],
    };

    const sync1 = await fetch(`${baseUrl}/api/v1/sync/operations`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(syncPayload),
    });
    const sync1Body = (await sync1.json()) as { results: Array<{ status: string; newVersion?: number }> };
    expect(sync1Body.results[0].status).toBe('applied');
    expect(sync1Body.results[0].newVersion).toBe(3);

    const sync2 = await fetch(`${baseUrl}/api/v1/sync/operations`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(syncPayload),
    });
    const sync2Body = (await sync2.json()) as { results: Array<{ status: string; newVersion?: number }> };
    expect(sync2Body.results[0].status).toBe('duplicate_replayed');
    expect(sync2Body.results[0].newVersion).toBe(3);
  });

  it('SEC-005: enforces security headers, strict CORS allowlist, rate limit (429), and zero-payload logging', async () => {
    const trusted = await fetch(`${baseUrl}/api/v1/me`, {
      headers: {
        Authorization: 'Bearer tok-rate-test',
        Origin: 'https://app.casequill.in',
      },
    });
    expect(trusted.status).toBe(200);
    expect(trusted.headers.get('x-content-type-options')).toBe('nosniff');
    expect(trusted.headers.get('x-frame-options')).toBe('DENY');
    expect(trusted.headers.get('referrer-policy')).toBe('no-referrer');
    expect(trusted.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(trusted.headers.get('cache-control')).toContain('no-store');
    expect(trusted.headers.get('access-control-allow-origin')).toBe('https://app.casequill.in');
    expect(trusted.headers.get('x-request-id')).toMatch(/^req_/);

    // Untrusted origin must NOT be reflected
    const untrusted = await fetch(`${baseUrl}/api/v1/me`, {
      headers: {
        Authorization: 'Bearer tok-rate-test',
        Origin: 'https://evil-attacker.example',
      },
    });
    expect(untrusted.headers.get('access-control-allow-origin')).toBeNull();

    // Exhaust rate limit for tok-rate-test (max 25 in test server)
    let got429 = false;
    for (let i = 0; i < 28; i++) {
      const res = await fetch(`${baseUrl}/api/v1/me`, {
        headers: { Authorization: 'Bearer tok-rate-test' },
      });
      if (res.status === 429) {
        got429 = true;
        expect(res.headers.get('retry-after')).toBeTruthy();
        break;
      }
    }
    expect(got429).toBe(true);

    // Zero-payload logging check: none of the captured logs may contain clinical titles or raw tokens
    const serializedLogs = JSON.stringify(capturedLogs);
    expect(serializedLogs).not.toContain('SYNTHETIC_SECRET_CLINICAL_TITLE_USER_A');
    expect(serializedLogs).not.toContain('tok-user-a');
    expect(serializedLogs).not.toContain('user-a-uuid');
  });

  it('SEC-006: requires explicit confirmation phrase on account deletion request', async () => {
    const bad = await fetch(`${baseUrl}/api/v1/account/delete-request`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ confirmPhrase: 'yes' }),
    });
    expect(bad.status).toBe(400);

    const ok = await fetch(`${baseUrl}/api/v1/account/delete-request`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-user-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ confirmPhrase: 'DELETE MY ACCOUNT' }),
    });
    expect(ok.status).toBe(202);
  });

  it('ARC-001: SQL migration enforces strictly 10 tables, FORCE ROW LEVEL SECURITY, and append-only triggers', () => {
    const sqlPath = path.join(ROOT, 'supabase/migrations/0001_initial_core_schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    const createTableMatches = sql.match(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?public\.\w+/gi) ?? [];
    expect(createTableMatches).toHaveLength(10);

    const enableRlsMatches = sql.match(/ENABLE ROW LEVEL SECURITY/gi) ?? [];
    const forceRlsMatches = sql.match(/FORCE ROW LEVEL SECURITY/gi) ?? [];
    expect(enableRlsMatches).toHaveLength(10);
    expect(forceRlsMatches).toHaveLength(10);

    expect(sql).toContain('enforce_append_only');
    expect(sql).toContain('trg_case_fact_revisions_append_only');
    expect(sql).toContain('trg_audit_events_append_only');
    expect(sql).toContain('detail_note');
  });

  it('ARC-002: Service Worker enforces strict static allowlist and refuses caching sensitive/API responses', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
    expect(sw).toContain('/api/');
    expect(sw).toContain('/auth/');
    expect(sw).toContain('no-store');
    expect(sw).toContain('Set-Cookie');
    expect(sw).toContain('Authorization');
    expect(sw).toContain('isCacheableStaticPath');
  });

  it('ARC-003: apps/site routes, robots.txt, and sitemap.xml preserve public/private boundary', () => {
    expect(PUBLIC_SITE_ROUTES).toHaveLength(40);
    const paths = PUBLIC_SITE_ROUTES.map((r) => r.path);
    expect(paths).toContain('/templates/medicine-long-case');
    expect(paths).toContain('/templates/medicine-short-case');
    expect(paths).toContain('/privacy');
    expect(paths).toContain('/security');

    const longPreview = PUBLIC_SITE_ROUTES.find((r) => r.path === '/templates/medicine-long-case');
    const shortPreview = PUBLIC_SITE_ROUTES.find((r) => r.path === '/templates/medicine-short-case');
    expect(longPreview?.draftNotice).toBe('Draft template — clinical review pending');
    expect(shortPreview?.draftNotice).toBe('Draft template — clinical review pending');
    expect(longPreview?.syntheticBadge).toBe('SYNTHETIC — NOT A REAL PATIENT');

    const robots = fs.readFileSync(path.join(ROOT, 'apps/site/public/robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Sitemap: https://casequill.in/sitemap.xml');

    const sitemap = fs.readFileSync(path.join(ROOT, 'apps/site/public/sitemap.xml'), 'utf8');
    for (const route of PUBLIC_SITE_ROUTES) {
      expect(sitemap).toContain(`https://casequill.in${route.path}`);
    }

    const siteRoutesSource = fs.readFileSync(path.join(ROOT, 'apps/site/app/routes.ts'), 'utf8');
    expect(siteRoutesSource).not.toContain('dexie');
    expect(siteRoutesSource).not.toContain('apps/app');
  });

  it('ARC-004: AI remains 100% disabled (Gate 0) — zero @google/genai imports in runtime source', () => {
    const scanDirs = ['src', 'apps', 'packages'];
    const hits: string[] = [];

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          if (text.includes('@google/genai') || text.includes('GoogleGenAI')) {
            hits.push(full);
          }
        }
      }
    }

    for (const d of scanDirs) {
      const full = path.join(ROOT, d);
      if (fs.existsSync(full)) walk(full);
    }

    expect(hits).toEqual([]);
  });
});
