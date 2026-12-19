import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CASEQUILL_KEYWORD_CLUSTERS,
  OPTIMIZATION_DISCIPLINE_GLOSSARY,
  PRODUCT_ROUTE_REGISTRY,
  PUBLIC_AEO_FAQS,
  PUBLIC_SITE_ORIGIN,
  auditTechnicalSeoHealth,
  buildRouteJsonLdGraph,
  buildRouteSeoSpec,
  getSitemapEligibleRoutes,
  serializeJsonLdSafe,
} from '../../packages/config/src/index.ts';
import nextRobots from '../../apps/site/app/robots.ts';
import nextSitemap from '../../apps/site/app/sitemap.ts';
import {
  PUBLIC_SITE_ROUTES,
  buildNextRouteMetadata,
  buildPublicJsonLd,
} from '../../apps/site/app/routes.ts';

const ROOT = path.resolve(__dirname, '../..');

describe('Stage 13 — SEO, Technical SEO, Schema.org, GEO/AEO & Crawling Boundaries', () => {
  it('passes automated Technical SEO audit across all 40 public routes and all private noindex routes with 0 errors', () => {
    const audit = auditTechnicalSeoHealth(PUBLIC_SITE_ORIGIN);
    const errors = audit.issues.filter((i) => i.severity === 'error');

    expect(audit.totalPublicRoutes).toBe(40);
    expect(audit.totalPrivateNoindexRoutes).toBeGreaterThanOrEqual(8);
    expect(errors).toEqual([]);
    expect(audit.score).toBeGreaterThanOrEqual(95);
  });

  it('emits valid Schema.org @graph for public routes and strictly blocks private/admin/system JSON-LD', () => {
    const homeGraph = buildRouteJsonLdGraph('/', PUBLIC_SITE_ORIGIN);
    expect(homeGraph).not.toBeNull();
    const homeNodes = (homeGraph?.['@graph'] as Array<Record<string, unknown>>) ?? [];
    const homeTypes = homeNodes.map((n) => n['@type']);
    expect(homeTypes).toContain('Organization');
    expect(homeTypes).toContain('WebSite');
    expect(homeTypes).toContain('BreadcrumbList');
    expect(homeTypes).toContain('SoftwareApplication');
    expect(homeTypes).toContain('FAQPage');

    const docsGraph = buildRouteJsonLdGraph('/docs/fact-states', PUBLIC_SITE_ORIGIN);
    const docsTypes = ((docsGraph?.['@graph'] as Array<Record<string, unknown>>) ?? []).map(
      (n) => n['@type'],
    );
    expect(docsTypes).toContain('LearningResource');

    const installGraph = buildRouteJsonLdGraph('/install', PUBLIC_SITE_ORIGIN);
    const installTypes = ((installGraph?.['@graph'] as Array<Record<string, unknown>>) ?? []).map(
      (n) => n['@type'],
    );
    expect(installTypes).toContain('HowTo');

    // Never emit JSON-LD or allow indexing on private/admin/system routes
    const privateRoutes = PRODUCT_ROUTE_REGISTRY.filter((r) => !r.indexable);
    for (const priv of privateRoutes) {
      expect(buildRouteSeoSpec(priv.path).robots).toBe('noindex, nofollow');
      expect(buildRouteJsonLdGraph(priv.path)).toBeNull();
    }
  });

  it('never fabricates aggregateRating or fake reviews and escapes HTML injection in JSON-LD', () => {
    for (const route of getSitemapEligibleRoutes()) {
      const graph = buildRouteJsonLdGraph(route.path);
      expect(graph).not.toBeNull();
      const serialized = serializeJsonLdSafe(graph!);
      expect(serialized).not.toContain('aggregateRating');
      expect(serialized).not.toContain('reviewRating');
    }

    const malicious = serializeJsonLdSafe({
      name: '</script><script>alert("xss")</script>&test',
    });
    expect(malicious).not.toContain('<');
    expect(malicious).not.toContain('>');
    expect(malicious).not.toContain('&');
    expect(malicious).toContain('\\u003c/script\\u003e');
  });

  it('keeps Next.js App Router sitemap.ts, robots.ts, routes.ts, and XML sitemaps in 100% parity', () => {
    const sitemapEntries = nextSitemap();
    expect(sitemapEntries.length).toBe(40);
    expect(PUBLIC_SITE_ROUTES.length).toBe(40);

    const homeMeta = buildNextRouteMetadata('/');
    expect(homeMeta.alternates.canonical).toBe('https://casequill.in/');
    expect(homeMeta.robots.index).toBe(true);
    expect(buildPublicJsonLd('/')?.['@context']).toBe('https://schema.org');

    const robotsConfig = nextRobots();
    expect(robotsConfig.sitemap).toBe('https://casequill.in/sitemap.xml');
    const allDisallows = robotsConfig.rules.flatMap((r) =>
      Array.isArray(r.disallow) ? r.disallow : [r.disallow],
    );
    expect(allDisallows).toContain('/app/');
    expect(allDisallows).toContain('/admin/');
    expect(allDisallows).toContain('/api/');

    const publicSitemapXml = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');
    const siteSitemapXml = fs.readFileSync(path.join(ROOT, 'apps/site/public/sitemap.xml'), 'utf8');
    const publicLocCount = (publicSitemapXml.match(/<loc>/g) ?? []).length;
    const siteLocCount = (siteSitemapXml.match(/<loc>/g) ?? []).length;
    expect(publicLocCount).toBe(40);
    expect(siteLocCount).toBe(40);
    expect(publicSitemapXml).not.toContain('/admin');
    expect(publicSitemapXml).not.toContain('/app/');
  });

  it('publishes citation-ready llms.txt, llms-full.txt, robots.txt, and og-card.svg with Gate 0 & privacy guarantees', () => {
    const llmsTxt = fs.readFileSync(path.join(ROOT, 'apps/site/public/llms.txt'), 'utf8');
    const rootLlmsTxt = fs.readFileSync(path.join(ROOT, 'public/llms.txt'), 'utf8');
    const llmsFull = fs.readFileSync(path.join(ROOT, 'apps/site/public/llms-full.txt'), 'utf8');
    const siteRobots = fs.readFileSync(path.join(ROOT, 'apps/site/public/robots.txt'), 'utf8');
    const appRobots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
    const ogCard = fs.readFileSync(path.join(ROOT, 'public/og-card.svg'), 'utf8');

    expect(llmsTxt).toContain('Gate 0');
    expect(llmsTxt).toContain('Draft v1');
    expect(llmsTxt).toContain('noindex, nofollow');
    expect(llmsTxt).toContain('NOT an Electronic Health Record');
    expect(rootLlmsTxt).toBe(llmsTxt);
    expect(llmsFull).toContain('9 Explicit Clinical Fact States');
    expect(llmsFull).toContain('never replaces hospital medical records');

    expect(siteRobots).toContain('OAI-SearchBot');
    expect(siteRobots).toContain('PerplexityBot');
    expect(siteRobots).toContain('Claude-SearchBot');
    expect(siteRobots).toContain('Disallow: /admin/');
    expect(siteRobots).toContain('Disallow: /app/');
    expect(appRobots).toContain('Disallow: /');

    expect(ogCard).toContain('<svg');
    expect(ogCard).toContain('CaseQuill');
  });

  it('defines non-overlapping discipline glossary (with ASO gated), India-first keywords, and AEO FAQs', () => {
    const acronyms = OPTIMIZATION_DISCIPLINE_GLOSSARY.map((g) => g.acronym);
    for (const required of ['SEO', 'Local SEO', 'International SEO', 'GEO', 'AEO', 'AIO / LLMO', 'AIX', 'AX', 'SXO', 'AMO', 'ASO', 'SMO']) {
      expect(acronyms).toContain(required);
    }
    const aso = OPTIMIZATION_DISCIPLINE_GLOSSARY.find((g) => g.acronym === 'ASO');
    expect(aso?.activeStatus).toBe('Future (Gated)');

    expect(CASEQUILL_KEYWORD_CLUSTERS.length).toBeGreaterThanOrEqual(10);
    expect(PUBLIC_AEO_FAQS.length).toBeGreaterThanOrEqual(6);
    for (const kw of CASEQUILL_KEYWORD_CLUSTERS) {
      expect(PRODUCT_ROUTE_REGISTRY.some((r) => r.path === kw.targetRoute && r.indexable)).toBe(true);
    }
  });
});
