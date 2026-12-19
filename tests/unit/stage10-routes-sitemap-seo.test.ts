import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  generatePublicSitemapXml,
  getSitemapEligibleRoutes,
  PRODUCT_ROUTE_REGISTRY,
} from '@casequill/config';
import { PUBLIC_SITE_ROUTES } from '../../apps/site/app/routes.ts';
import { SYSTEM_HTTP_ERRORS } from '../../apps/app/src/components/SystemStatesLibrary.tsx';
import { AUTH_STATE_SPECS } from '../../apps/app/src/features/AuthStatesView.tsx';
import http from 'node:http';
import { createCaseQuillApiApp } from '../../apps/api/src/router.ts';

describe('Stage 10 — Unified Route Registry, Sitemap, SEO & System States', () => {
  it('enforces unique route IDs and unique surface+path pairs across the entire product', () => {
    const ids = new Set<string>();
    const surfacePaths = new Set<string>();

    for (const route of PRODUCT_ROUTE_REGISTRY) {
      expect(ids.has(route.id)).toBe(false);
      ids.add(route.id);

      const key = `${route.surface}:${route.path}`;
      expect(surfacePaths.has(key)).toBe(false);
      surfacePaths.add(key);
    }

    expect(PRODUCT_ROUTE_REGISTRY.length).toBeGreaterThanOrEqual(40);
  });

  it('keeps apps/site/app/routes.ts and apps/site/public/sitemap.xml 100% synchronized with the route registry', () => {
    const eligible = getSitemapEligibleRoutes();
    expect(eligible.length).toBe(40);
    expect(PUBLIC_SITE_ROUTES.length).toBe(eligible.length);

    const expectedXml = generatePublicSitemapXml();
    const diskXml = readFileSync(
      resolve(process.cwd(), 'apps/site/public/sitemap.xml'),
      'utf8',
    );
    expect(diskXml.trim()).toBe(expectedXml.trim());
  });

  it('strictly excludes private app, admin, auth, API, system, and internal routes from sitemap.xml', () => {
    const xml = readFileSync(
      resolve(process.cwd(), 'apps/site/public/sitemap.xml'),
      'utf8',
    );
    const forbiddenFragments = [
      '/app/',
      '/admin',
      '/api/',
      '/auth',
      '/system/',
      'app.casequill.in',
      'admin.casequill.in',
      'role-based-handbooks',
      'legal-approval-checklist',
    ];
    for (const bad of forbiddenFragments) {
      expect(xml).not.toContain(bad);
    }

    const nonPublicRoutes = PRODUCT_ROUTE_REGISTRY.filter(
      (r) => r.surface === 'app' || r.surface === 'admin' || r.surface === 'system',
    );
    expect(nonPublicRoutes.length).toBeGreaterThanOrEqual(8);
    for (const route of nonPublicRoutes) {
      expect(route.indexable).toBe(false);
      expect(route.includeInSitemap).toBe(false);
    }
  });

  it('enforces strict robots.txt separation between public site and private app origins', () => {
    const siteRobots = readFileSync(
      resolve(process.cwd(), 'apps/site/public/robots.txt'),
      'utf8',
    );
    expect(siteRobots).toContain('Disallow: /api/');
    expect(siteRobots).toContain('Disallow: /app/');
    expect(siteRobots).toContain('Disallow: /admin/');
    expect(siteRobots).toContain('Disallow: /auth/');
    expect(siteRobots).toContain('Disallow: /system/');
    expect(siteRobots).toContain('Sitemap: https://casequill.in/sitemap.xml');

    const privateAppRobots = readFileSync(
      resolve(process.cwd(), 'public/robots.txt'),
      'utf8',
    );
    expect(privateAppRobots).toContain('Disallow: /');
  });

  it('defines all 12 required HTTP global error & maintenance states cleanly without stack traces', () => {
    const requiredCodes = [
      '400',
      '401',
      '403',
      '404',
      '408',
      '409',
      '413',
      '429',
      '500',
      '502',
      '503',
      'maintenance',
    ];
    const definedCodes = SYSTEM_HTTP_ERRORS.map((e) => e.code);
    for (const code of requiredCodes) {
      expect(definedCodes).toContain(code);
    }
    expect(SYSTEM_HTTP_ERRORS.length).toBe(12);
  });

  it('covers all 13 authentication, OAuth, magic-link, eligibility D-02, and unsynced logout states', () => {
    const ids = AUTH_STATE_SPECS.map((s) => s.id);
    expect(ids).toContain('welcome');
    expect(ids).toContain('signin');
    expect(ids).toContain('google');
    expect(ids).toContain('magic_link');
    expect(ids).toContain('link_sent');
    expect(ids).toContain('link_expired');
    expect(ids).toContain('invalid_link');
    expect(ids).toContain('auth_failed');
    expect(ids).toContain('oauth_callback');
    expect(ids).toContain('session_expired');
    expect(ids).toContain('eligibility_d02');
    expect(ids).toContain('logout_unsynced');
    expect(ids).toContain('account_deletion');
    expect(AUTH_STATE_SPECS.length).toBe(13);
  });

  it('returns genuine HTTP 404 RESOURCE_NOT_FOUND with noindex and no-store on unknown /api/* routes', async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: (tok) =>
        tok === 'valid-stage10-token'
          ? { userId: 'u-stage10', role: 'student', displayName: 'Student S10' }
          : null,
    });

    const server = http.createServer(app);
    await new Promise<void>((resolveServer) => {
      server.listen(0, '127.0.0.1', () => resolveServer());
    });

    try {
      const address = server.address();
      if (!address || typeof address === 'string') {
        throw new Error('Could not determine ephemeral test server port');
      }

      // 1. Authenticated request to unknown /api/v1/* route -> 404 RESOURCE_NOT_FOUND
      const resAuth = await fetch(`http://127.0.0.1:${address.port}/api/v1/does-not-exist-stage10`, {
        headers: { Authorization: 'Bearer valid-stage10-token' },
      });
      expect(resAuth.status).toBe(404);
      expect(resAuth.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      expect(resAuth.headers.get('cache-control')).toContain('no-store');
      const bodyAuth = (await resAuth.json()) as { error?: { code?: string } };
      expect(bodyAuth.error?.code).toBe('RESOURCE_NOT_FOUND');

      // 2. Unauthenticated request to unknown /api/* namespace -> 404 RESOURCE_NOT_FOUND
      const resAnon = await fetch(`http://127.0.0.1:${address.port}/api/unknown-namespace`);
      expect(resAnon.status).toBe(404);
      expect(resAnon.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      const bodyAnon = (await resAnon.json()) as { error?: { code?: string } };
      expect(bodyAnon.error?.code).toBe('RESOURCE_NOT_FOUND');
    } finally {
      await new Promise<void>((resolveClose) => server.close(() => resolveClose()));
    }
  });

  it('maintains honest Draft legal notices and zero fabricated compliance claims in PublicSiteApp', () => {
    const siteSource = readFileSync(
      resolve(process.cwd(), 'apps/site/src/PublicSiteApp.tsx'),
      'utf8',
    );
    expect(siteSource).toContain('Draft v1.0 — Pending Qualified Indian Legal Review');
    expect(siteSource).toContain('Draft template — clinical review pending');
    expect(siteSource).toContain('FUTURE ROADMAP — NOT ACTIVE IN MVP');
    expect(siteSource).not.toMatch(/DPDP\s+Certified|HIPAA\s+Certified|NMC\s+Approved/i);
  });
});
