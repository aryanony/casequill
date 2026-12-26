/**
 * CaseQuill Full-Stack Entry Server (Express + Vite dev middleware / static prod dist).
 *
 * Serves:
 * - /api/clinical/*  (Server-side Gemini clinical history-taking & reasoning engine)
 * - /api/v1/*        (Versioned CaseQuill REST API: cases, templates, library, RAG, admin)
 * - /healthz, /readyz
 * - /                (Vite SPA dev middleware in development, dist/ static assets in production)
 */

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createClinicalAiRouter } from './server/clinical-ai-service.ts';
import { createCaseQuillApiApp } from './apps/api/src/router.ts';
import {
  checkSupabaseReadiness,
  createSupabaseTokenVerifier,
} from './apps/api/src/supabase-adapter.ts';

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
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
    allowedOrigins: [
      `http://localhost:${PORT}`,
      ...(process.env.APP_URL?.trim() ? [process.env.APP_URL.trim()] : []),
    ],
    environment: isProduction ? 'production' : 'local',
    releaseVersion: process.env.CASEQUILL_RELEASE_VERSION ?? '0.3.0-local',
    maintenanceMode: () => process.env.CASEQUILL_MAINTENANCE_MODE === 'true',
    checkDatabaseReady: supabaseConfigured
      ? () => checkSupabaseReadiness({ url: supabaseUrl, anonKey: supabaseAnonKey })
      : async () => false,
    supabaseConfigured,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    onLog: (entry) => {
      console.log(JSON.stringify(entry));
    },
  });

  // Mount server-side Gemini AI Clinical Reasoning routes
  app.use('/api/clinical', createClinicalAiRouter());

  // Mount versioned /api/v1 REST API, /healthz, and /readyz before SPA fallback
  app.use('/api/v1', (req, res, next) => {
    const origUrl = req.url;
    req.url = `/api/v1${origUrl.startsWith('/') ? origUrl : `/${origUrl}`}`;
    coreApp(req, res, (err?: unknown) => {
      req.url = origUrl;
      next(err);
    });
  });
  app.get('/healthz', (req, res, next) => coreApp(req, res, next));
  app.get('/readyz', (req, res, next) => coreApp(req, res, next));

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `CaseQuill server listening on http://localhost:${PORT} (mode=${isProduction ? 'production' : 'development'}, clinicalAI=${Boolean(process.env.GEMINI_API_KEY?.trim()) ? 'configured' : 'missing_key'}, supabase=${supabaseConfigured ? 'configured' : 'offline_local'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start CaseQuill server:', err);
  process.exit(1);
});
