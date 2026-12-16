/**
 * Next.js App Router dynamic robots.ts for casequill.in.
 * Allows search & transparent answer crawlers on public educational routes ONLY.
 * Strictly disallows private clinical app (/app/), Admin (/admin/), Auth (/auth/), API (/api/), and System states.
 */
import { PUBLIC_SITE_ORIGIN } from '@casequill/config';

const DISALLOWED_PATHS = ['/api/', '/app/', '/admin/', '/auth/', '/system/'];

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot'],
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${PUBLIC_SITE_ORIGIN}/sitemap.xml`,
    host: PUBLIC_SITE_ORIGIN,
  };
}
