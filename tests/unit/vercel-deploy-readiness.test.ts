import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { caseQuillVercelApp } from '../../api/_vercel-entry.ts';

const ROOT = path.resolve(__dirname, '../..');

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('Combined Vercel Deployment & Documentation Readiness', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    server = http.createServer(caseQuillVercelApp);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to bind ephemeral server for Vercel API handler test');
    }
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('validates root vercel.json combined frontend + backend config with bun install and bundled api/index.mjs', () => {
    const config = readJson('vercel.json');
    expect(config.framework).toBe('vite');
    expect(config.installCommand).toBe('bun install');
    expect(config.buildCommand).toBe('bun run build && bun run build:api');
    expect(config.outputDirectory).toBe('dist');

    const functions = config.functions as Record<string, { maxDuration: number; memory: number }>;
    expect(functions['api/index.mjs']).toBeDefined();
    expect(functions['api/index.mjs'].maxDuration).toBeGreaterThanOrEqual(10);

    const rewrites = config.rewrites as Array<{ source: string; destination: string }>;
    expect(rewrites.some((r) => r.source === '/api/(.*)' && r.destination === '/api/index.mjs')).toBe(true);
    expect(rewrites.some((r) => r.source === '/healthz' && r.destination === '/api/index.mjs')).toBe(true);
    expect(rewrites.some((r) => r.source === '/readyz' && r.destination === '/api/index.mjs')).toBe(true);

    const spaCatchAll = rewrites.find((r) => r.destination === '/index.html');
    expect(spaCatchAll).toBeDefined();
    expect(spaCatchAll?.source).toContain('sitemap\\.xml');
    expect(spaCatchAll?.source).toContain('robots\\.txt');
    expect(spaCatchAll?.source).toContain('sw\\.js');
    expect(spaCatchAll?.source).toContain('brand/');

    const headers = config.headers as Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }>;
    const globalHeaders = headers.find((h) => h.source === '/(.*)')?.headers ?? [];
    expect(globalHeaders.some((h) => h.key === 'Content-Security-Policy')).toBe(true);
    expect(globalHeaders.some((h) => h.key === 'Strict-Transport-Security')).toBe(true);
    expect(globalHeaders.some((h) => h.key === 'X-Frame-Options' && h.value === 'DENY')).toBe(true);

    const apiHeaders = headers.find((h) => h.source === '/api/(.*)')?.headers ?? [];
    expect(apiHeaders.some((h) => h.key === 'Cache-Control' && h.value.includes('no-store'))).toBe(true);
    expect(apiHeaders.some((h) => h.key === 'X-Robots-Tag' && h.value.includes('noindex'))).toBe(true);

    // Pre-bundled Vercel serverless output must contain zero unresolved tsconfig alias imports
    const bundlePath = path.join(ROOT, 'api/index.mjs');
    expect(fs.existsSync(bundlePath)).toBe(true);
    const bundleCode = fs.readFileSync(bundlePath, 'utf8');
    expect(bundleCode).not.toMatch(/from\s+["']@casequill\//);
  });

  it('keeps staging split Vercel configs aligned with bun install (no npm ci or frozen failure)', () => {
    for (const file of ['vercel.app.staging.json', 'vercel.site.staging.json']) {
      const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
      expect(raw).not.toContain('npm ci');
      expect(raw).not.toContain('--frozen-lockfile');
      expect(raw).toContain('"installCommand": "bun install"');
    }
  });

  it('serves /healthz as 200 and /readyz as fail-closed 503 when Supabase env is absent', async () => {
    const healthRes = await fetch(`${baseUrl}/healthz`);
    expect(healthRes.status).toBe(200);
    const healthBody = (await healthRes.json()) as Record<string, unknown>;
    expect(healthBody.status).toBe('ok');

    const readyRes = await fetch(`${baseUrl}/readyz`);
    expect(readyRes.status).toBe(503);
    const readyBody = (await readyRes.json()) as Record<string, unknown>;
    expect(readyBody.ready).toBe(false);
  });

  it('serves public /api/v1/departments (20 total, 9 available) and fails closed on protected routes', async () => {
    const deptRes = await fetch(`${baseUrl}/api/v1/departments`);
    expect(deptRes.status).toBe(200);
    const deptBody = (await deptRes.json()) as {
      departments: Array<{ status: string }>;
    };
    expect(deptBody.departments.length).toBe(20);
    expect(deptBody.departments.filter((d) => d.status === 'available').length).toBe(9);

    const casesRes = await fetch(`${baseUrl}/api/v1/cases`);
    expect(casesRes.status).toBe(401);

    const unknownV1Res = await fetch(`${baseUrl}/api/v1/nonexistent-endpoint`);
    expect(unknownV1Res.status).toBe(401);

    const unknownRes = await fetch(`${baseUrl}/api/unknown`);
    expect(unknownRes.status).toBe(404);
    const unknownBody = (await unknownRes.json()) as { error?: { code?: string } };
    expect(unknownBody.error?.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('includes polished README, hero SVG banner, launch guide, and updated roadmap', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/brand/readme-hero.svg'))).toBe(true);
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('./public/brand/readme-hero.svg');
    expect(readme).toContain('bun install');
    expect(readme).toContain('api/index.mjs');
    expect(readme).toContain('VERCEL_SUPABASE_LAUNCH_GUIDE.md');
    expect(readme).toContain('Gate 0');

    const launchGuide = fs.readFileSync(
      path.join(ROOT, 'docs/operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md'),
      'utf8',
    );
    expect(launchGuide).toContain('0001_initial_core_schema.sql');
    expect(launchGuide).toContain('0006_ai_gateway_byok_proposed.sql');
    expect(launchGuide).toContain('/api/v1/billing/webhooks/razorpay');

    const roadmap = fs.readFileSync(
      path.join(ROOT, 'docs/roadmap/master-roadmap-and-changelog.md'),
      'utf8',
    );
    expect(roadmap).toContain('40-route');
    expect(roadmap).toContain('9 published specialties');
  });
});
