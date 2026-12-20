'use server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { currentClient, salonIdFor, setClientCookie } from '@/lib/client-auth';
import { sendClientResetEmail } from '@/lib/notify';
import { checkPhone } from '@/lib/phone';
import { allow, clientIp } from '@/lib/rate-limit';
import { supabaseAdmin } from '@/lib/supabase/admin';

type Res = { error?: string; notice?: string };

export async function saveDetails(slug: string, i: { name: string; email: string; phone: string }): Promise<Res> {
  const salonId = await salonIdFor(slug); if (!salonId) return { error: 'This page is not available.' };
  const me = await currentClient(salonId); if (!me) return { error: 'Please sign in again.' };
  const name = i.name.trim(), email = i.email.trim().toLowerCase();
  if (!name) return { error: 'Add your name.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Enter a valid email address.' };
  const ph = checkPhone(i.phone, true); if (ph.error) return { error: ph.error };
  const { error } = await supabaseAdmin().rpc('client_update_details_any', { p_account: me.id, p_name: name, p_email: email, p_phone: ph.value });
  if (error) return { error: /email_taken/.test(error.message) ? 'That email is already used by another account.' : 'Could not save your details. Please try again.' };
  revalidatePath(`/b/${slug}/account`);
  return { notice: 'Details saved' };
}

export async function changePassword(slug: string, password: string): Promise<Res> {
  const salonId = await salonIdFor(slug); if (!salonId) return { error: 'This page is not available.' };
  const me = await currentClient(salonId); if (!me) return { error: 'Please sign in again.' };
  if (password.length < 8) return { error: 'Use at least 8 characters.' };
  const { data, error } = await supabaseAdmin().rpc('client_set_password', { p_account: me.id, p_password: password });
  if (error || !data) return { error: 'Could not update your password. Please try again.' };
  await setClientCookie(String(data));
  return { notice: 'Password updated' };
}

/** Emails a reset link for the Blooma account, sent as the salon the client is on. The answer, and how long it takes, is the same whether or not the email has an account, so nobody can use this to find out. */
export async function requestClientReset(slug: string, rawEmail: string): Promise<Res> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  const salonId = await salonIdFor(slug); if (!salonId) return { error: 'This page is not available.' };
  if (!(await allow('creset:' + (await clientIp()), 10, 3600)) || !(await allow(`creset-to:${salonId}:${email}`, 3, 3600))) return { error: 'Too many reset emails for now. Check your inbox, or try again in an hour.' };
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? `https://${h.get('x-forwarded-host') ?? h.get('host')}`;
  after(async () => {
    try {
      const { data: token, error } = await supabaseAdmin().rpc('client_request_reset_any', { p_email: email });
      if (error) throw new Error(error.message);
      if (token) await sendClientResetEmail(salonId, email, `${origin}/b/${slug}/account/reset/${token}`);
    } catch (e) { console.error('client reset email failed', e instanceof Error ? e.message : e); }
  });
  return {};
}

/** Saves a new password from a reset link and signs the customer in. `expired` means the link itself is no longer any good. */
export async function finishClientReset(slug: string, token: string, password: string): Promise<Res & { expired?: boolean }> {
  if (password.length < 8) return { error: 'Use at least 8 characters.' };
  if (password.length > 72) return { error: 'Use 72 characters or fewer.' };
  const salonId = await salonIdFor(slug); if (!salonId) return { error: 'This page is not available.' };
  if (!(await allow('creset-save:' + (await clientIp()), 20, 3600))) return { error: 'Too many attempts. Please try again later.' };
  const { data, error } = await supabaseAdmin().rpc('client_reset_password_any', { p_token: token, p_password: password });
  if (error && /link_expired/.test(error.message)) return { expired: true };
  if (error || !data) { console.error('client_reset_password failed', error?.message); return { error: 'Could not save your password. Please try again.' }; }
  await setClientCookie(String(data));
  return { notice: 'Password updated' };
}
