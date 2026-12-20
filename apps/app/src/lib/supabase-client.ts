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

export async function signOutAndRevokeSession(
  scope: 'local' | 'global' = 'local',
): Promise<{ error: string | null }> {
  const client = getSupabaseBrowserClient();
  if (!client) return { error: null };
  const { error } = await client.auth.signOut({ scope });
  return { error: error ? 'Could not complete sign-out cleanly.' : null };
}

export interface SignUpProfileMetadata {
  fullName: string;
  phone: string;
  city: string;
  college: string;
  course: string;
  sessionYear: string;
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  redirectTo?: string,
  profile?: SignUpProfileMetadata,
): Promise<{ error: string | null; requiresEmailVerification: boolean }> {
  const cfg = getStagingAuthConfig();
  if (cfg.reasonIfBlocked) return { error: cfg.reasonIfBlocked, requiresEmailVerification: false };
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    return { error: 'Enter a valid email address.', requiresEmailVerification: false };
  }
  if (password.length < 10) {
    return { error: 'Use a password with at least 10 characters.', requiresEmailVerification: false };
  }
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.', requiresEmailVerification: false };

  const cleanField = (val: string | undefined, max = 120): string =>
    (val ?? '').trim().slice(0, max);

  const sanitizedMeta = profile
    ? {
        full_name: cleanField(profile.fullName, 100),
        phone: cleanField(profile.phone, 24),
        city: cleanField(profile.city, 80),
        college: cleanField(profile.college, 140),
        course: cleanField(profile.course, 60),
        session_year: cleanField(profile.sessionYear, 60),
      }
    : undefined;

  const { data, error } = await client.auth.signUp({
    email: trimmed,
    password,
    options: {
      emailRedirectTo: redirectTo ?? window.location.origin,
      ...(sanitizedMeta ? { data: sanitizedMeta } : {}),
    },
  });
  if (error) {
    // Non-enumerating safe copy so attackers cannot probe registered accounts
    return {
      error: 'Unable to complete registration right now. Check your details or try signing in.',
      requiresEmailVerification: false,
    };
  }
  return {
    error: null,
    requiresEmailVerification: Boolean(data.user && !data.session),
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<{ error: string | null }> {
  const cfg = getStagingAuthConfig();
  if (cfg.reasonIfBlocked) return { error: cfg.reasonIfBlocked };
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@') || !password) {
    return { error: 'Enter your email address and password.' };
  }
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.' };

  const { error } = await client.auth.signInWithPassword({
    email: trimmed,
    password,
  });
  return {
    error: error
      ? 'Invalid email or password, or your email is not verified yet.'
      : null,
  };
}

export async function requestPasswordResetEmail(
  email: string,
  redirectTo?: string,
): Promise<{ error: string | null; neutralNotice: string }> {
  const neutralNotice =
    'If an account exists for that email address, a password reset link has been sent.';
  const cfg = getStagingAuthConfig();
  if (cfg.reasonIfBlocked) return { error: cfg.reasonIfBlocked, neutralNotice };
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    return { error: 'Enter a valid email address.', neutralNotice };
  }
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.', neutralNotice };

  await client.auth.resetPasswordForEmail(trimmed, {
    redirectTo: redirectTo ?? `${window.location.origin}?auth=reset-password`,
  });
  // Always return neutral response to prevent account enumeration
  return { error: null, neutralNotice };
}

export async function updateAuthenticatedPassword(
  newPassword: string,
): Promise<{ error: string | null }> {
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.' };
  if (newPassword.length < 10) {
    return { error: 'Choose a new password with at least 10 characters.' };
  }
  const { error } = await client.auth.updateUser({ password: newPassword });
  return {
    error: error
      ? 'Password could not be updated. Open a fresh reset link and try again.'
      : null,
  };
}

export async function resendEmailVerification(
  email: string,
  redirectTo?: string,
): Promise<{ error: string | null }> {
  const cfg = getStagingAuthConfig();
  if (cfg.reasonIfBlocked) return { error: cfg.reasonIfBlocked };
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    return { error: 'Enter a valid email address.' };
  }
  const client = getSupabaseBrowserClient();
  if (!client) return { error: 'Supabase client unavailable.' };

  const { error } = await client.auth.resend({
    type: 'signup',
    email: trimmed,
    options: { emailRedirectTo: redirectTo ?? window.location.origin },
  });
  return {
    error: error ? 'Could not resend verification email right now. Wait a moment and retry.' : null,
  };
}
