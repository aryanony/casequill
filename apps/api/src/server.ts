/**
 * Standalone CaseQuill API Server Entry Point (Staging / Self-Hosted Node).
 * Fails closed if required Supabase environment variables are missing in staging/production.
 */

import 'dotenv/config';
import { createCaseQuillApiApp } from './router.ts';
import { checkSupabaseReadiness, createSupabaseTokenVerifier } from './supabase-adapter.ts';

const env =
  process.env.CASEQUILL_ENV === 'production'
    ? 'production'
    : process.env.CASEQUILL_ENV === 'staging'
      ? 'staging'
      : 'local';

const supabaseUrl = process.env.SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'startup_blocked_missing_supabase_env',
      environment: env,
      message: 'SUPABASE_URL and SUPABASE_ANON_KEY are required to boot the staging API server.',
    }),
  );
  process.exit(1);
}

const allowedOrigins = (process.env.API_ALLOWED_ORIGINS ?? 'https://app-staging.casequill.in')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const { app } = createCaseQuillApiApp({
  verifyToken: createSupabaseTokenVerifier({ url: supabaseUrl, anonKey: supabaseAnonKey }),
  defaultPlanTier: 'free',
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET,
  allowedOrigins,
  environment: env,
  releaseVersion: process.env.CASEQUILL_RELEASE_VERSION ?? '0.1.0-staging',
  maintenanceMode: () => process.env.CASEQUILL_MAINTENANCE_MODE === 'true',
  checkDatabaseReady: () => checkSupabaseReadiness({ url: supabaseUrl, anonKey: supabaseAnonKey }),
  onLog: (entry) => {
    // Strictly zero-payload structured JSON logging
    console.log(JSON.stringify(entry));
  },
});

const port = Number(process.env.API_PORT ?? 3001);
app.listen(port, '0.0.0.0', () => {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'casequill_api_started',
      environment: env,
      port,
      aiGate: 'GATE_0_DISABLED',
    }),
  );
});
