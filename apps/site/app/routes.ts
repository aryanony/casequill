/**
 * Next.js App Router Public Site Metadata & Route Registry (casequill.in — Stage 13).
 * Derived directly from PRODUCT_ROUTE_REGISTRY & seo-engine in @casequill/config.
 * Strict isolation: never imports Dexie, user accounts, or private case storage.
 */
import {
  PUBLIC_SITE_ORIGIN,
  PRIVATE_APP_ORIGIN,
  buildRouteJsonLdGraph,
  buildRouteSeoSpec,
  generatePublicSitemapXml,
  getSitemapEligibleRoutes,
  serializeJsonLdSafe,
  type ProductRouteDefinition,
  type RouteSeoSpec,
} from '@casequill/config';

export {
  PUBLIC_SITE_ORIGIN,
  PRIVATE_APP_ORIGIN,
  buildRouteJsonLdGraph,
  buildRouteSeoSpec,
  generatePublicSitemapXml,
  serializeJsonLdSafe,
};

export interface PublicSiteRoute {
  id: string;
  path: string;
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  noindex: false;
  heading: string;
  summary: string;
  taxonomy: string;
  status: ProductRouteDefinition['status'];
  approvalBadge?: string;
  draftNotice?: string;
  syntheticBadge?: string;
  seoSpec: RouteSeoSpec;
}

export const PUBLIC_SITE_ROUTES: PublicSiteRoute[] = getSitemapEligibleRoutes().map((r) => {
  const seoSpec = buildRouteSeoSpec(r.path, PUBLIC_SITE_ORIGIN);
  return {
    id: r.id,
    path: r.path,
    title: r.title,
    description: r.description,
    canonicalUrl: seoSpec.canonicalUrl,
    ogType: seoSpec.ogType,
    noindex: false,
    heading: r.title.split(' — ')[0] ?? r.title,
    summary: r.description,
    taxonomy: r.taxonomy ?? 'Product',
    status: r.status,
    approvalBadge: r.approvalBadge,
    draftNotice: r.path.startsWith('/templates')
      ? 'Draft template — clinical review pending'
      : undefined,
    syntheticBadge:
      r.path.startsWith('/templates/') || r.path === '/synthetic-demo'
        ? 'SYNTHETIC — NOT A REAL PATIENT'
        : undefined,
    seoSpec,
  };
});

export function buildNextRouteMetadata(path: string) {
  const spec = buildRouteSeoSpec(path, PUBLIC_SITE_ORIGIN);
  return {
    title: spec.title,
    description: spec.description,
    alternates: {
      canonical: spec.canonicalUrl,
      languages: {
        'en-IN': spec.canonicalUrl,
        en: spec.canonicalUrl,
        'x-default': spec.canonicalUrl,
      },
    },
    robots:
      spec.robots === 'index, follow'
        ? { index: true, follow: true }
        : { index: false, follow: false },
    openGraph: {
      type: spec.ogType,
      title: spec.title,
      description: spec.description,
      url: spec.canonicalUrl,
      siteName: 'CaseQuill',
      locale: spec.locale,
      images: [
        {
          url: spec.ogImage,
          width: 1200,
          height: 630,
          type: spec.ogImage.endsWith('.jpg') ? 'image/jpeg' : 'image/png',
          alt: spec.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: spec.title,
      description: spec.description,
      images: [spec.ogImage],
    },
  };
}

export function buildPublicJsonLd(path = '/') {
  return buildRouteJsonLdGraph(path, PUBLIC_SITE_ORIGIN);
}
