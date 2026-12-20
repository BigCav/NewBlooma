import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';

/**
 * Customer accounts are completely separate from staff logins: own tables, own opaque session cookie, never the Supabase auth session.
 * One account works at every salon on Blooma, so the session is the same whichever salon's page the client is on.
 */
const COOKIE = 'aster_client';
const MAX_AGE = 60 * 60 * 24 * 30;

export type ClientAccount = { id: string; name: string; email: string; phone: string };

export async function salonIdFor(slug: string): Promise<string | null> {
  const { data } = await supabaseAdmin().from('salons').select('id').eq('slug', slug).maybeSingle();
  return data?.id ?? null;
}

export async function setClientCookie(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: MAX_AGE });
}
export async function clearClientCookie() { (await cookies()).delete(COOKIE); }
export async function clientToken(): Promise<string | null> { return (await cookies()).get(COOKIE)?.value ?? null; }

/** The signed-in customer, or null. The salon does not matter: the account is Blooma-wide. */
export async function currentClient(_salonId?: string): Promise<ClientAccount | null> {
  const token = await clientToken();
  if (!token) return null;
  const { data } = await supabaseAdmin().rpc('client_session_any', { p_token: token });
  if (!data || !data.email) return null;
  return { id: String(data.id), name: String(data.name ?? ''), email: String(data.email), phone: String(data.phone ?? '') };
}
