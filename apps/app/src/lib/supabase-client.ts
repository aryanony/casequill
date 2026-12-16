/**
 * CaseQuill Browser Supabase Auth Client (Staging / Production).
 *
 * Security & D-02 Governance Invariants:
 * - Reads ONLY browser-safe VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
 * - NEVER references or imports SUPABASE_SERVICE_ROLE_KEY.
 * - Enforces the D-02 Age Eligibility Gate: personalised account sign-in/registration
 *   remains locked behind VITE_PERSONALIZED_AUTH_ENABLED="true" until Indian legal counsel
 *   approves the age-eligibility model. Synthetic sample access works without login.
 * - AI remains 100% disabled under Gate 0 (D-04).
 */

import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

export interface AuthSessionSummary {
  userId: string;
  emailMasked: string;
  accessToken: string;
  expiresAt: number | null;
}

export interface StagingAuthConfigState {
  supabaseConfigured: boolean;
  personalizedAuthEnabled: boolean;
  apiBaseUrl: string;
  reasonIfBlocked: string | null;
}

function readEnv(key: string): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return metaEnv?.[key]?.trim() ?? '';
}

export function getStagingAuthConfig(): StagingAuthConfigState {
  const url = readEnv('VITE_SUPABASE_URL');
  const anonKey = readEnv('VITE_SUPABASE_ANON_KEY');
  const apiBaseUrl = readEnv('VITE_API_BASE_URL');
  const personalizedAuthEnabled = readEnv('VITE_PERSONALIZED_AUTH_ENABLED') === 'true';
  const supabaseConfigured = Boolean(url && anonKey);

  let reasonIfBlocked: string | null = null;
  if (!supabaseConfigured) {
    reasonIfBlocked =
      'Staging Supabase credentials (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured in this preview environment. Local offline mode remains fully active.';
  } else if (!personalizedAuthEnabled) {
    reasonIfBlocked =
      'Personalised account creation is gated pending D-02 Indian legal approval of the age-eligibility model. Synthetic samples remain available without sign-in.';
  }

  return {
    supabaseConfigured,
    personalizedAuthEnabled,
    apiBaseUrl,
    reasonIfBlocked,
  };
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  const url = readEnv('VITE_SUPABASE_URL');
  const anonKey = readEnv('VITE_SUPABASE_ANON_KEY');
  if (!url || !anonKey) return null;

  if (!cachedClient) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    });
  }
  return cachedClient;
}

export function maskEmailForDisplay(email: string | undefined): string {
  if (!email || !email.includes('@')) return 'Authenticated user';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `*@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

export function summarizeSession(session: Session | null): AuthSessionSummary | null {
  if (!session?.user?.id || !session.access_token) return null;
  return {
    userId: session.user.id,
    emailMasked: maskEmailForDisplay(session.user.email),
    accessToken: session.access_token,
    expiresAt: session.expires_at ?? null,
  };
}

export async function signInWithGoogleOAuth(redirectTo?: string): Promise<{ error: string | null }> {
  const cfg = getStagingAuthConfig();
  if (cfg.reasonIfBlocked) return { error: cfg.reasonIfBlocked };
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.' };

  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectTo ?? window.location.origin,
    },
  });
  return { error: error ? 'Google sign-in could not be started. Please try again.' : null };
}

export async function signInWithEmailMagicLink(
  email: string,
  redirectTo?: string,
): Promise<{ error: string | null }> {
  const cfg = getStagingAuthConfig();
  if (cfg.reasonIfBlocked) return { error: cfg.reasonIfBlocked };
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes('@')) {
    return { error: 'Enter a valid email address for the magic link.' };
  }
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.' };

  const { error } = await client.auth.signInWithOtp({
    email: trimmed,
    options: {
      emailRedirectTo: redirectTo ?? window.location.origin,
      shouldCreateUser: true,
    },
  });
  return {
    error: error
      ? 'Could not send magic link right now. Verify your email or try again shortly.'
      : null,
  };
}

export async function signOutAndRevokeSession(): Promise<{ error: string | null }> {
  const client = getSupabaseBrowserClient();
  if (!client) return { error: null };
  const { error } = await client.auth.signOut({ scope: 'local' });
  return { error: error ? 'Could not complete sign-out cleanly.' : null };
}
