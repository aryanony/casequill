/**
 * Next.js App Router Root Layout Metadata & Global Entity Graph Foundation (casequill.in).
 * Strict boundary: Zero private clinical imports, zero fabricated ratings or reviewers, Gate 0 Zero-AI.
 */
import React from 'react';
import { PUBLIC_SITE_ORIGIN, buildRouteJsonLdGraph, serializeJsonLdSafe } from '@casequill/config';
import { buildNextRouteMetadata } from './routes.ts';

export const metadata = {
  metadataBase: new URL(PUBLIC_SITE_ORIGIN),
  ...buildNextRouteMetadata('/'),
  verification: process.env.VITE_GSC_VERIFICATION_TOKEN
    ? { google: process.env.VITE_GSC_VERIFICATION_TOKEN }
    : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const homeGraph = buildRouteJsonLdGraph('/', PUBLIC_SITE_ORIGIN);

  return (
    <html lang="en-IN">
      <head>
        {homeGraph ? (
          <script
            type="application/ld+json"
            // Safe serialized JSON-LD (angle brackets escaped via serializeJsonLdSafe)
            dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(homeGraph) }}
          />
        ) : null}
      </head>
      <body className="bg-[#F7F9F8] text-[#172B36] antialiased">{children}</body>
    </html>
  );
}
