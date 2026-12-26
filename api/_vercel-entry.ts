/**
 * Combined Vercel Serverless API Source Entrypoint.
 *
 * Underscore-prefixed so Vercel ignores this raw TS file (which uses tsconfig
 * path aliases `@casequill/*`). During `bun run build:api`, esbuild bundles
 * this file into a self-contained Node ESM serverless function at `api/index.mjs`
 * with zero workspace path-alias dependencies at runtime.
 *
 * Deployment Behavior:
 * - Reads Supabase & operational secrets strictly from Vercel Environment Variables.
 * - Supports both standard env names (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) and
 *   Vercel × Supabase Marketplace Integration connector names
 *   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
 *   `SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
 * - Fails closed before Supabase is connected:
 *   - `/healthz` returns 200 OK with service status & Gate 0 lock state.
 *   - `/readyz` returns 503 `{ ready: false, database: 'unavailable' }` until
 *     Supabase URL and anon/publishable key are configured & reachable.
 *   - Public read-only endpoints (`/api/v1/status`, `/api/v1/departments`,
 *     `/api/v1/templates`, `/api/v1/pricing`, `/api/v1/growth/public-config`) work immediately.
 *   - Every authenticated route returns 401 fail-closed until Supabase env vars are configured.
 * - Admin routes remain strictly fail-closed unless a server-side admin verifier is bound.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import { createCaseQuillApiApp } from '../apps/api/src/router.ts';
import {
  checkSupabaseReadiness,
  createSupabaseTokenVerifier,
} from '../apps/api/src/supabase-adapter.ts';
import { createClinicalAiRouter } from '../server/clinical-ai-service.ts';
import express from 'express';

function resolveEnvironment(): 'local' | 'staging' | 'production' {
  const explicit = process.env.CASEQUILL_ENV?.trim().toLowerCase();
  if (explicit === 'production') return 'production';
  if (explicit === 'staging') return 'staging';
  if (process.env.VERCEL_ENV === 'production') return 'production';
  if (process.env.VERCEL_ENV === 'preview') return 'staging';
  return 'local';
}

function resolveAllowedOrigins(): string[] {
  const origins = new Set<string>();
  const configured = process.env.API_ALLOWED_ORIGINS ?? '';
  for (const item of configured.split(',')) {
    const trimmed = item.trim();
    if (trimmed) origins.add(trimmed);
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) origins.add(appUrl);
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) origins.add(`https://${vercelUrl}`);
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) origins.add(`https://${vercelProdUrl}`);
  if (origins.size === 0) {
    origins.add('http://localhost:3000');
  }
  return Array.from(origins);
}

const supabaseUrl = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  ''
).trim();
const supabaseAnonKey = (
  process.env.SUPABASE_ANON_KEY ??
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  ''
).trim();
const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const { app: coreApp } = createCaseQuillApiApp({
  verifyToken: supabaseConfigured
    ? createSupabaseTokenVerifier({ url: supabaseUrl, anonKey: supabaseAnonKey })
    : () => null,
  defaultPlanTier: 'free',
  paymentWebhookSecret:
    process.env.RAZORPAY_WEBHOOK_SECRET ?? process.env.PAYMENT_WEBHOOK_SECRET,
  allowedOrigins: resolveAllowedOrigins(),
  environment: resolveEnvironment(),
  releaseVersion: process.env.CASEQUILL_RELEASE_VERSION ?? '0.2.0-vercel',
  maintenanceMode: () => process.env.CASEQUILL_MAINTENANCE_MODE === 'true',
  checkDatabaseReady: supabaseConfigured
    ? () => checkSupabaseReadiness({ url: supabaseUrl, anonKey: supabaseAnonKey })
    : async () => false,
  supabaseConfigured,
  aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  onLog: (entry) => {
    // Zero-payload structured JSON logs only
    console.log(JSON.stringify(entry));
  },
});

const app = express();
app.disable('x-powered-by');
app.use(
  express.json({
    limit: '512kb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);
app.use('/api/clinical', createClinicalAiRouter());
app.use(coreApp);

export const caseQuillVercelApp = app;

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
