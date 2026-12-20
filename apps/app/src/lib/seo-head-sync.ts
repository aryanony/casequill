/**
 * CaseQuill Runtime Document SEO, OpenGraph, Twitter/X, Hreflang & Schema.org JSON-LD Synchronizer.
 *
 * Keeps `<head>` metadata 100% accurate across client-side surface & route navigation:
 * - Public Website (`site`) & Knowledge Hub (`docs`): injects route-specific title, meta description,
 *   canonical URL, OpenGraph & Twitter cards, hreflang (`en-IN`, `en`, `x-default`), `index, follow`,
 *   and XSS-safe Schema.org JSON-LD `@graph`.
 * - Private Clinical Workspace (`clinical`), Admin (`admin`), & System States (`states`):
 *   enforces `noindex, nofollow` and removes public JSON-LD to guarantee strict indexing isolation.
 */

import {
  buildRouteJsonLdGraph,
  buildRouteSeoSpec,
  PUBLIC_SITE_ORIGIN,
  serializeJsonLdSafe,
} from '@casequill/config';
import type { AnalyticsSurface } from './analytics-engine.ts';

const ROUTE_JSONLD_SCRIPT_ID = 'casequill-route-jsonld';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function syncRouteSeoHead(surface: AnalyticsSurface, routePath = '/'): void {
  if (typeof document === 'undefined') return;

  const isPublic = surface === 'site' || surface === 'docs';
  if (!isPublic) {
    upsertMetaTag('name', 'robots', 'noindex, nofollow');
    if (surface === 'admin') {
      document.title = 'CaseQuill Admin Control Centre — Restricted';
    } else if (surface === 'states') {
      document.title = 'System & Recovery States — CaseQuill';
    } else {
      document.title = 'CaseQuill — Clinical Documentation & Learning Workspace';
    }
    const existingScript = document.getElementById(ROUTE_JSONLD_SCRIPT_ID);
    if (existingScript) existingScript.remove();
    return;
  }

  const origin =
    typeof window !== 'undefined' && window.location.hostname === 'casequill.in'
      ? window.location.origin
      : PUBLIC_SITE_ORIGIN;

  const spec = buildRouteSeoSpec(routePath, origin);
  document.title = spec.title;

  upsertMetaTag('name', 'description', spec.description);
  upsertMetaTag('name', 'robots', spec.robots);
  upsertMetaTag('property', 'og:type', spec.ogType);
  upsertMetaTag('property', 'og:title', spec.title);
  upsertMetaTag('property', 'og:description', spec.description);
  upsertMetaTag('property', 'og:url', spec.canonicalUrl);
  upsertMetaTag('property', 'og:site_name', 'CaseQuill');
  upsertMetaTag('property', 'og:locale', spec.locale);
  upsertMetaTag('property', 'og:image', spec.ogImage);
  upsertMetaTag('property', 'og:image:secure_url', spec.ogImage);
  upsertMetaTag('property', 'og:image:type', spec.ogImage.endsWith('.jpg') ? 'image/jpeg' : 'image/png');
  upsertMetaTag('property', 'og:image:width', '1200');
  upsertMetaTag('property', 'og:image:height', '630');
  upsertMetaTag('property', 'og:image:alt', spec.title);
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', spec.title);
  upsertMetaTag('name', 'twitter:description', spec.description);
  upsertMetaTag('name', 'twitter:image', spec.ogImage);
  upsertMetaTag('name', 'twitter:image:src', spec.ogImage);
  upsertMetaTag('name', 'twitter:image:alt', spec.title);

  upsertLinkTag('canonical', spec.canonicalUrl);
  for (const alt of spec.hreflangs) {
    upsertLinkTag('alternate', alt.href, alt.lang);
  }

  const graph = buildRouteJsonLdGraph(spec.path, origin);
  let jsonLdScript = document.getElementById(ROUTE_JSONLD_SCRIPT_ID) as HTMLScriptElement | null;
  if (graph) {
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.id = ROUTE_JSONLD_SCRIPT_ID;
      jsonLdScript.type = 'application/ld+json';
      document.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = serializeJsonLdSafe(graph);
  } else if (jsonLdScript) {
    jsonLdScript.remove();
  }
}
