// Thin auth wrappers around the shared Supabase client. Every function
// degrades gracefully: if the client is null (env not configured) or the
// network call throws, we return { ok: false, error } — never throw to UI.
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export interface AuthResult {
  ok: boolean;
  error?: string;
  userId?: string;
}

const OFFLINE = 'BACKEND_UNAVAILABLE';

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true, userId: data.user?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true, userId: data.user?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}

export async function resetPassword(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}

export async function signOutSupabase(): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { error } = await supabase.auth.signOut();
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session ?? null;
  } catch {
    return null;
  }
}

export async function upsertProfile(username: string, displayName: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    const userId = userData?.user?.id;
    if (userErr || !userId) return { ok: false, error: 'AUTH_REQUIRED' };
    const { error } = await supabase.from('profiles').upsert(
      {
        user_id: userId,
        username: username.trim().toLowerCase(),
        display_name: displayName,
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      // 23505 = Postgres unique violation (username already taken)
      if (error.code === '23505' || /duplicate|unique/i.test(error.message)) {
        return { ok: false, error: 'USERNAME_TAKEN' };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, userId };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}

// Sign in with Apple (iOS). The app gets an identity token from Apple's native
// sheet and exchanges it for a Supabase session. Requires the Apple provider
// to be enabled in Supabase (Authentication → Providers → Apple) with this
// app's bundle id (com.outft.app) listed as an authorized client id.
export async function signInWithAppleToken(identityToken: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: identityToken });
    if (error) return { ok: false, error: error.message };
    return { ok: true, userId: data.user?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}

// Returns the signed-in user's profile, creating one if this is their first
// sign-in. Apple only shares the user's name on the very first sign-in, so
// `suggestedName` may be empty for returning users — their stored profile
// is used instead.
export async function ensureProfile(
  suggestedName: string,
  fallbackHandle: string,
): Promise<AuthResult & { displayName?: string }> {
  if (!supabase) return { ok: false, error: OFFLINE };
  try {
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    const userId = userData?.user?.id;
    if (userErr || !userId) return { ok: false, error: 'AUTH_REQUIRED' };

    const { data: existing } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('user_id', userId)
      .maybeSingle();
    if (existing?.display_name) return { ok: true, userId, displayName: existing.display_name };

    const displayName = suggestedName.trim() || fallbackHandle;
    const base =
      displayName.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'outfitter';
    // Usernames are unique: retry with a short suffix if the base is taken.
    for (let attempt = 0; attempt < 4; attempt++) {
      const username = attempt === 0 ? base : `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await upsertProfile(username, displayName);
      if (res.ok) return { ok: true, userId, displayName };
      if (res.error !== 'USERNAME_TAKEN') return res;
    }
    return { ok: false, error: 'USERNAME_TAKEN' };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'NETWORK_ERROR' };
  }
}
