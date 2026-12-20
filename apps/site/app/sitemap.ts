/**
 * Next.js App Router dynamic sitemap.ts for casequill.in.
 * Single source of truth: includes ONLY public indexable routes from PRODUCT_ROUTE_REGISTRY.
 */
import { getSitemapEligibleRoutes, PUBLIC_SITE_ORIGIN } from '@casequill/config';

export default function sitemap() {
  const cleanOrigin = PUBLIC_SITE_ORIGIN.replace(/\/+$/, '');
  return getSitemapEligibleRoutes().map((route) => ({
    url: route.path === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${route.path}`,
    changeFrequency:
      route.path === '/' || route.path.startsWith('/templates') || route.surface === 'docs'
        ? ('weekly' as const)
        : ('monthly' as const),
    priority: route.path === '/' ? 1.0 : route.surface === 'docs' ? 0.85 : 0.75,
  }));
}
