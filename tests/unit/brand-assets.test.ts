import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRouteSeoSpec, PUBLIC_SITE_ORIGIN } from '../../packages/config/src/index.ts';

const ROOT = path.resolve(__dirname, '../..');

function readPngHeader(relPath: string): { width: number; height: number; colorType: number } {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  // PNG signature + IHDR chunk starts at byte 16
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25] ?? -1;
  return { width, height, colorType };
}

describe('Official CaseQuill Brand Logo, Favicons, PWA Icons & OG Assets', () => {
  it('ships crisp PNG assets with exact required dimensions and color formats', () => {
    const logo = readPngHeader('public/brand/casequill-logo.png');
    expect(logo.width).toBe(960);
    expect(logo.height).toBe(960);

    const mark = readPngHeader('public/brand/casequill-mark.png');
    expect(mark.width).toBe(512);
    expect(mark.height).toBe(512);

    const mark128 = readPngHeader('public/brand/casequill-mark-128.png');
    expect(mark128.width).toBe(128);
    expect(mark128.height).toBe(128);

    const fav16 = readPngHeader('public/favicon-16x16.png');
    expect([fav16.width, fav16.height]).toEqual([16, 16]);

    const fav32 = readPngHeader('public/favicon-32x32.png');
    expect([fav32.width, fav32.height]).toEqual([32, 32]);

    const fav48 = readPngHeader('public/favicon-48x48.png');
    expect([fav48.width, fav48.height]).toEqual([48, 48]);

    // iOS Apple Touch Icon MUST be 180x180 opaque RGB (no alpha channel = colorType 2)
    const apple = readPngHeader('public/apple-touch-icon.png');
    expect([apple.width, apple.height]).toEqual([180, 180]);
    expect(apple.colorType).toBe(2);

    const pwa192 = readPngHeader('public/pwa-192x192.png');
    expect([pwa192.width, pwa192.height]).toEqual([192, 192]);

    const pwa512 = readPngHeader('public/pwa-512x512.png');
    expect([pwa512.width, pwa512.height]).toEqual([512, 512]);

    // Maskable icon MUST be opaque full-bleed 512x512 (colorType 2)
    const maskable = readPngHeader('public/pwa-maskable-512x512.png');
    expect([maskable.width, maskable.height]).toEqual([512, 512]);
    expect(maskable.colorType).toBe(2);

    // OpenGraph PNG card MUST be 1200x630 in both root public/ and apps/site/public/
    const rootOg = readPngHeader('public/og-image.png');
    expect([rootOg.width, rootOg.height]).toEqual([1200, 630]);
    const siteOg = readPngHeader('apps/site/public/og-image.png');
    expect([siteOg.width, siteOg.height]).toEqual([1200, 630]);

    const icoStat = fs.statSync(path.join(ROOT, 'public/favicon.ico'));
    expect(icoStat.size).toBeGreaterThan(1000);
  });

  it('wires favicons, icon.svg, apple-touch-icon, and og-image.png in HTML, SEO engine, and SW', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('/favicon.ico');
    expect(html).toContain('/favicon-32x32.png');
    expect(html).toContain('/favicon-16x16.png');
    expect(html).toContain('/icon.svg');
    expect(html).toContain('/apple-touch-icon.png');
    expect(html).toContain('/og-image.png');
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');

    const adminHtml = fs.readFileSync(path.join(ROOT, 'apps/admin/index.html'), 'utf8');
    expect(adminHtml).toContain('/favicon.ico');
    expect(adminHtml).toContain('/icon.svg');
    expect(adminHtml).toContain('/apple-touch-icon.png');

    const iconSvg = fs.readFileSync(path.join(ROOT, 'public/icon.svg'), 'utf8');
    expect(iconSvg).toContain('data:image/png;base64,');

    const spec = buildRouteSeoSpec('/', PUBLIC_SITE_ORIGIN);
    expect(spec.ogImage).toBe(`${PUBLIC_SITE_ORIGIN}/og-image.png`);

    const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
    expect(sw).toContain('/brand/casequill-mark.png');
    expect(sw).toContain('/brand/casequill-logo.png');
    expect(sw).toContain('/og-image.png');
  });

  it('removes legacy plain "CQ" text boxes from app, site, knowledge hub, and splash', () => {
    const files = [
      'packages/ui/src/SplashAndLoaders.tsx',
      'apps/app/src/App.tsx',
      'apps/site/src/PublicSiteApp.tsx',
      'apps/site/src/KnowledgeHubApp.tsx',
      'apps/admin/src/AdminApp.tsx',
    ];
    for (const rel of files) {
      const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(content).toContain('CaseQuillBrandMark');
      expect(content).not.toMatch(/>\s*CQ\s*</);
    }
  });
});
