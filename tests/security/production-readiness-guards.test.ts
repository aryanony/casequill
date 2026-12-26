import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createCaseQuillApiApp } from '../../apps/api/src/router.ts';
import {
  decryptApiKeySecret,
  encryptApiKeySecret,
  redactSecretsFromText,
} from '../../apps/api/src/ai-gateway/crypto-vault.ts';

function read(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Final Production Readiness, Admin Privacy, CSP, Webhook rawBody & Local/Cloud Guards', () => {
  it('excludes private admin URLs and links from public discovery files and student navigation', () => {
    expect(read('apps/site/public/llms.txt')).not.toContain('admin.casequill.in');
    expect(read('apps/site/public/sitemap.xml')).not.toContain('admin');
    expect(read('apps/site/src/PublicSiteApp.tsx')).not.toContain('Admin Control Centre (Separate)');
    expect(read('apps/site/src/components/InteractiveSitemapPage.tsx')).not.toContain("['admin', 'Admin']");
    expect(read('apps/app/src/App.tsx')).not.toContain('sidebar-admin-link');
    expect(read('apps/app/src/App.tsx')).not.toContain("id: 'surface-admin'");
    expect(read('apps/app/src/features/AccountPrivacyView.tsx')).not.toContain('open-admin-surface-btn');
  });

  it('configures vercel.json CSP to allow blob PDF reader iframes while blocking clickjacking', () => {
    const vercel = JSON.parse(read('vercel.json')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const rootHeaders = vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? [];
    const csp = rootHeaders.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
    expect(csp).toContain("frame-src 'self' blob:");
    expect(csp).toContain("object-src 'self' blob:");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("script-src 'self'");
  });

  it('preserves rawBody in both local server.ts and Vercel api/_vercel-entry.ts for webhook HMAC verification', () => {
    const serverTs = read('server.ts');
    const vercelEntry = read('api/_vercel-entry.ts');
    expect(serverTs).toContain('.rawBody = buf.toString');
    expect(vercelEntry).toContain('.rawBody = buf.toString');
    expect(serverTs).toContain('supabaseConfigured');
    expect(vercelEntry).toContain('supabaseConfigured');
    expect(serverTs).toContain('aiConfigured');
    expect(vercelEntry).toContain('aiConfigured');
  });

  it('reports honest local_first vs supabase_connected readiness on /api/v1/status with zero leaked secrets', async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: () => null,
      supabaseConfigured: false,
      aiConfigured: false,
    });
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise<void>((r) => server.once('listening', r));
      const { port } = server.address() as AddressInfo;
      const res = await fetch(`http://127.0.0.1:${port}/api/v1/status`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        operationMode: string;
        readiness: {
          localFirst: boolean;
          supabaseConfigured: boolean;
          aiConfigured: boolean;
          modeCLocked: boolean;
        };
      };
      expect(body.operationMode).toBe('local_first');
      expect(body.readiness).toEqual({
        localFirst: true,
        supabaseConfigured: false,
        aiConfigured: false,
        modeCLocked: true,
      });
    } finally {
      await new Promise<void>((r) => server.close(() => r()));
    }
  });

  it('validates migration 0007 preserves forward-only safety, FORCE RLS, and Mode C lock CHECK', () => {
    const sql = read('supabase/migrations/0007_medical_library_ocr_rag_governance.sql');
    expect(sql).toContain('CREATE EXTENSION IF NOT EXISTS vector;');
    expect(sql).toContain("CHECK (gate_id <> 'mode_c_real_patient_cds' OR enabled = FALSE)");
    expect(sql).toContain('FORCE ROW LEVEL SECURITY');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.match_book_chunks');
    expect(sql).not.toMatch(/DROP TABLE public\.(cases|profiles)/i);
  });

  it('encrypts BYOK secrets with AES-256-GCM AAD isolation and redacts keys from error summaries', () => {
    const fakeKey = 'sk-test-1234567890abcdefghijklmnop';
    const env = encryptApiKeySecret(fakeKey, 'user-a:openai');
    expect(env.ciphertextB64).not.toContain(fakeKey);
    expect(env.keyFingerprintLast4).toBe('••••mnop');
    expect(decryptApiKeySecret(env, 'user-a:openai')).toBe(fakeKey);
    // Cross-user AAD tampering must fail decryption
    expect(() => decryptApiKeySecret(env, 'user-b:openai')).toThrow();
    const redacted = redactSecretsFromText(`Auth failed with ${fakeKey} and Bearer eyJhbGciOiJIUzI1NiJ9.abcdefghij`, [fakeKey]);
    expect(redacted).not.toContain(fakeKey);
    expect(redacted).toContain('[REDACTED]');
  });
});
