/**
 * Real Supabase Staging Authentication & RLS-Preserving Database Adapter.
 *
 * Security invariants:
 * - Verifies caller JWTs via Supabase Auth (`auth.getUser(token)`) — never trusts unverified payloads.
 * - Executes routine user database operations with a per-request Supabase client bound to the
 *   caller's own `Authorization: Bearer <token>` so PostgreSQL `FORCE ROW LEVEL SECURITY`
 *   remains enforced at the database layer.
 * - NEVER uses SUPABASE_SERVICE_ROLE_KEY for normal user CRUD.
 * - Scrubs tokens, emails, phone numbers, ABHA numbers, and clinical payloads from error diagnostics.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthPrincipal, TokenVerifier } from './router.ts';

export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
}

export interface ScrubbedErrorRecord {
  timestamp: string;
  requestId: string;
  code: string;
  safeMessage: string;
}

const SENSITIVE_PATTERN =
  /(Bearer\s+[A-Za-z0-9\-._~+/]+=*|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\+91[-\s]?\d{10}|\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b)/gi;

export function scrubErrorForMonitoring(
  err: unknown,
  requestId: string,
  code = 'INTERNAL_ERROR',
): ScrubbedErrorRecord {
  const raw = err instanceof Error ? err.name : 'UnknownError';
  const safeMessage = raw.replace(SENSITIVE_PATTERN, '[REDACTED]').slice(0, 120);
  return {
    timestamp: new Date().toISOString(),
    requestId,
    code,
    safeMessage,
  };
}

/**
 * Creates a per-request Supabase client authenticated AS THE CALLER so PostgreSQL RLS
 * (`auth.uid() = owner_id`) is always evaluated natively by Postgres.
 */
export function createSupabaseUserClient(
  config: SupabaseEnvConfig,
  accessToken: string,
): SupabaseClient {
  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

/**
 * Verifies a Supabase Auth access token against the staging Supabase Auth endpoint.
 * Fails closed (`null`) on missing, expired, malformed, or revoked tokens.
 */
export function createSupabaseTokenVerifier(config: SupabaseEnvConfig): TokenVerifier {
  const authClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return async (token: string): Promise<AuthPrincipal | null> => {
    if (!token || token.length < 20) return null;
    try {
      const { data, error } = await authClient.auth.getUser(token);
      if (error || !data?.user?.id) {
        return null;
      }

      const rawRole = data.user.user_metadata?.academic_role;
      const role: AuthPrincipal['role'] =
        rawRole === 'intern' || rawRole === 'postgraduate' || rawRole === 'doctor'
          ? rawRole
          : 'student';

      const displayName =
        typeof data.user.user_metadata?.display_name === 'string'
          ? data.user.user_metadata.display_name.slice(0, 120)
          : undefined;

      return {
        userId: data.user.id,
        role,
        displayName,
      };
    } catch {
      return null;
    }
  };
}

/**
 * Performs a non-sensitive readiness probe against the public `departments` catalog table.
 * Returns `true` only when Supabase PostgREST responds without transport or schema error.
 */
export async function checkSupabaseReadiness(config: SupabaseEnvConfig): Promise<boolean> {
  try {
    const anonClient = createClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await anonClient.from('departments').select('slug').limit(1);
    return !error;
  } catch {
    return false;
  }
}
