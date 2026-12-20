'use server';
import { addDaysYmd } from '@/lib/cal';
import { flushOutbox, sendClientCodeEmail } from '@/lib/notify';
import { checkPhone } from '@/lib/phone';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { allow, clientIp } from '@/lib/rate-limit';
import { currentClient, clearClientCookie, clientToken, setClientCookie, type ClientAccount } from '@/lib/client-auth';
import { friendly } from '@/lib/session';
import { minutesOfDay } from '@/lib/format';
import { nextAvailableLabel } from '@/lib/public';
import { outstandingForBooking } from '@/lib/forms';
import { birthdayDate } from '@/lib/marketing-shared';
import { icsPath } from '@/lib/booking-cal';
import { clientClash } from '@/lib/client-clash';
import { gapsOf } from '@/lib/gaps';

export type Slot = { key: string; min: number };

/** Open start times for one day. With "any team member" each start time appears once. */
export async function publicSlots(slug: string, date: string, serviceIds: string[], staffId: string): Promise<{ slots: Slot[]; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !serviceIds.length || serviceIds.length > 12) return { slots: [] };
  if (!(await allow('slots:' + (await clientIp()), 240, 600))) return { slots: [], error: 'Too many requests from here for now. Please try again in a few minutes.' };
  const sb = supabaseAdmin();
  const { data: salon } = await sb.from('salons').select('id,timezone').eq('slug', slug).maybeSingle();
  if (!salon) return { slots: [] };
  const { data, error } = await sb.rpc('available_slots', { p_salon: salon.id, p_service_ids: serviceIds, p_staff: staffId && staffId !== 'any' ? staffId : null, p_from: date, p_to: date, p_mode: 'public' });
  if (error) return { slots: [], error: 'Could not load times. Please try again.' };
  const seen = new Set<string>(); const slots: Slot[] = [];
  for (const r of data ?? []) { if (seen.has(r.starts_at)) continue; seen.add(r.starts_at); slots.push({ key: `${r.staff_id}|${r.starts_at}`, min: minutesOfDay(r.starts_at, salon.timezone) }); }
  return { slots };
}

/** The first day between from and to (inclusive) that still has an open online time for these services and this team member ("any" for anyone), so the time step can open there. */
/** Every day from `from` to `to` (in the salon's time zone) that still has a free time for these services and this person, in order. Null if it could not be checked. */
export async function freeDays(slug: string, serviceIds: string[], staffId: string, from: string, to: string): Promise<string[] | null> {
  const ok = /^\d{4}-\d{2}-\d{2}$/;
  if (!ok.test(from) || !ok.test(to) || to < from || !serviceIds.length || serviceIds.length > 12) return null;
  if ((Date.parse(to) - Date.parse(from)) / 864e5 > 62) return null;
  if (!(await allow('slots:' + (await clientIp()), 240, 600))) return null;
  const sb = supabaseAdmin();
  const { data: salon } = await sb.from('salons').select('id,timezone').eq('slug', slug).maybeSingle();
  if (!salon) return null;
  // The database hands back at most 1,000 times per request, and a busy team has more than that in a few weeks, so ask a week at a
  // time (all weeks at once) and page through any week that fills a page. Otherwise later days would look fully booked.
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: salon.timezone });
  const staff = staffId && staffId !== 'any' ? staffId : null;
  const week = async (a: string, b: string): Promise<string[] | null> => {
    const got: string[] = [];
    for (let i = 0; i < 20; i++) {
      const { data, error } = await sb.rpc('available_slots', { p_salon: salon.id, p_service_ids: serviceIds, p_staff: staff, p_from: a, p_to: b, p_mode: 'public' })
        .order('starts_at').range(i * 1000, i * 1000 + 999);
      if (error) return null;
      const rows = (data ?? []) as { starts_at: string }[];
      for (const r of rows) got.push(r.starts_at);
      if (rows.length < 1000) break;
    }
    return got;
  };
  const spans: [string, string][] = [];
  for (let a = from; a <= to; a = addDaysYmd(a, 7)) { const b = addDaysYmd(a, 6); spans.push([a, b < to ? b : to]); }
  const parts = await Promise.all(spans.map(([a, b]) => week(a, b)));
  if (parts.some((x) => x === null)) return null;
  const out = new Set<string>();
  for (const part of parts) for (const t of part as string[]) out.add(fmt.format(new Date(t)));
  return [...out].sort();
}

/** Next open online time for the chosen services (or the quickest on the menu), for the banner on the first step. */
export async function nextAvailable(slug: string, serviceIds: string[], staffId?: string): Promise<string | null> {
  if (serviceIds.length > 12) return null;
  if (!(await allow('slots:' + (await clientIp()), 240, 600))) return null;
  const { data: salon } = await supabaseAdmin().from('salons').select('id,timezone').eq('slug', slug).maybeSingle();
  if (!salon) return null;
  return nextAvailableLabel(salon.id, salon.timezone, serviceIds, staffId).catch(() => null);
}

export type BookInput = { services: string[]; slot: string; name: string; email: string; phone: string; notes: string; website: string; password?: string; code?: string; marketing?: boolean; birthday?: { month: number; day: number } };

export type Account = { name: string; email: string; phone: string };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const toAccount = (c: ClientAccount | null): Account | null => (c ? { name: c.name, email: c.email, phone: c.phone } : null);

/** The signed-in customer, if any. One Blooma account works at every salon; separate from staff logins. */
export async function clientMe(_slug: string): Promise<Account | null> {
  return toAccount(await currentClient());
}

/**
 * Does this email already have a Blooma account? The details step asks before showing the rest of the form, so someone with an account
 * signs in rather than registering again. Rate limited, so it cannot be used to work through a list of addresses.
 */
export async function emailHasAccount(rawEmail: string): Promise<{ account?: boolean; error?: string }> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  if (!(await allow('acct-check:' + (await clientIp()), 30, 600))) return { error: 'Too many tries from here for now. Please wait a few minutes and try again.' };
  const { data, error } = await supabaseAdmin().rpc('client_account_exists', { p_email: email });
  if (error) { console.error('client_account_exists failed', error.message); return { error: 'Something went wrong. Please try again.' }; }
  return { account: !!data };
}

/**
 * Making an account for an email a salon already has bookings under would show those bookings, so the person first proves the email is
 * theirs with a code we email. `needed: false` means the email is new to Blooma and no code is asked for.
 */
export async function sendAccountCode(slug: string, rawEmail: string): Promise<{ needed?: boolean; error?: string }> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  const sb = supabaseAdmin();
  const { data: salon } = await sb.from('salons').select('id').eq('slug', slug).maybeSingle();
  if (!salon) return { error: 'This booking page is not available.' };
  const { data: known, error } = await sb.rpc('client_email_known', { p_email: email });
  if (error) { console.error('client_email_known failed', error.message); return { error: 'Something went wrong. Please try again.' }; }
  if (!known) return { needed: false };
  if (!(await allow('acode:' + (await clientIp()), 10, 3600)) || !(await allow('acode-to:' + email, 4, 3600))) return { error: 'Too many codes for now. Check your inbox, or try again in an hour.' };
  const { data: code, error: ce } = await sb.rpc('client_email_code_new', { p_email: email });
  if (ce || !code) { console.error('client_email_code_new failed', ce?.message); return { error: 'Something went wrong. Please try again.' }; }
  try { await sendClientCodeEmail(salon.id, email, String(code)); } catch (e) { console.error('account code email failed', e instanceof Error ? e.message : e); return { error: 'We could not send the code. Please try again.' }; }
  return { needed: true };
}

/** Is this the code we emailed? Checked before the summary step; the account itself uses it up when it is made. */
export async function checkAccountCode(rawEmail: string, code: string): Promise<{ ok?: boolean; error?: string }> {
  const digits = code.replace(/\D/g, '');
  if (digits.length !== 6) return { error: 'Enter the 6 digit code from the email.' };
  if (!(await allow('acode-check:' + (await clientIp()), 30, 600))) return { error: 'Too many tries. Please wait a few minutes.' };
  const { data, error } = await supabaseAdmin().rpc('client_email_code_check', { p_email: rawEmail.trim().toLowerCase(), p_code: digits, p_use: false });
  if (error) return { error: 'Something went wrong. Please try again.' };
  return data ? { ok: true } : { error: 'That code is not right, or it has expired. Check the email, or send a new code.' };
}

export async function clientSignIn(input: { slug: string; email: string; password: string }): Promise<{ error?: string; account?: Account }> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  if (!input.password || input.password.length > 200) return { error: 'Enter your password.' };
  try {
    if (!(await allow('csignin:' + (await clientIp()), 30, 600))) return { error: 'Too many attempts. Try again in a few minutes.' };
    const { data, error } = await supabaseAdmin().rpc('client_login_any', { p_email: email, p_password: input.password });
    if (error) {
      if (/too_many_attempts/.test(error.message)) return { error: 'Too many attempts. Try again in 15 minutes.' };
      if (!/bad_login/.test(error.message)) console.error('client_login failed', error.message);
      return { error: 'Email or password is incorrect.' };
    }
    if (!data) return { error: 'Email or password is incorrect.' };
    await setClientCookie(String(data));
    const account = toAccount(await currentClient());
    if (!account) { console.error('client_login: session not readable after sign-in'); return { error: 'Signed in, but we could not load your details. Please refresh and try again.' }; }
    return { account };
  } catch (e) {
    console.error('clientSignIn threw', e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

export async function clientSignOut(): Promise<void> {
  const t = await clientToken();
  if (t) await supabaseAdmin().rpc('client_logout', { p_token: t });
  await clearClientCookie();
}

export async function publicBook(slug: string, i: BookInput): Promise<{ error?: string; signIn?: boolean; code?: boolean; staffName?: string; ics?: string; account?: 'created' | 'exists' | 'saved'; forms?: { names: string[]; url: string; ask: boolean } }> {
  if (i.website) return { error: 'Could not complete your booking.' }; // honeypot
  if (i.name.length > 80 || i.email.length > 254 || i.phone.length > 30 || i.notes.length > 500 || i.services.length > 12 || i.slot.length > 100 || (i.password ?? '').length > 72) return { error: 'One of the details is too long. Please shorten it and try again.' };
  // Nobody books a salon solid or fills a stranger's inbox: cap bookings per address and per email.
  if (!(await allow('book:' + (await clientIp()), 8, 3600)) || !(await allow('book-to:' + i.email.trim().toLowerCase(), 6, 3600))) return { error: 'Too many bookings from here for now. Please call the salon, or try again later.' };
  const sb = supabaseAdmin();
  const { data: salon } = await sb.from('salons').select('id').eq('slug', slug).maybeSingle();
  if (!salon) return { error: 'This booking page is not available.' };
  // A flood of fake bookings could fill a whole calendar, so one salon can only take so many online bookings an hour.
  if (!(await allow('salon-book:' + salon.id, 60, 3600))) return { error: 'This salon is taking a lot of online bookings right now. Please call the salon, or try again later.' };
  const me = await currentClient(salon.id);
  const name = (me?.name || i.name).trim(), email = (me?.email || i.email).trim().toLowerCase();
  let phone = (i.phone.trim() || me?.phone || '').trim();
  if (!name) return { error: 'Please add your name.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Please add a valid email so we can confirm your booking.' };
  const ph = checkPhone(phone, true); if (ph.error) return { error: ph.error };
  phone = ph.value;
  if (!i.services.length || !i.slot) return { error: 'Choose your services and a time.' };
  if (!me && i.password !== undefined && i.password.length < 8) return { error: 'Choose a password with at least 8 characters.' };
  // One Blooma account per email: someone who has one signs in to book with it, so it is never registered twice.
  if (!me) {
    const { data: has } = await sb.rpc('client_account_exists', { p_email: email });
    if (has) return { error: 'You already have a Blooma account with this email. Sign in to book.', signIn: true };
  }
  const [staffId, startsAt] = i.slot.split('|');
  // Extras must go with a chosen service; an extra on its own is not a booking.
  const { data: picked } = await sb.from('services').select('id,is_addon').eq('salon_id', salon.id).in('id', i.services);
  const extras = (picked ?? []).filter((s) => s.is_addon).map((s) => s.id);
  if (!(picked ?? []).some((s) => !s.is_addon)) return { error: 'Choose a service to book.' };
  if (extras.length) {
    const { data: links } = await sb.from('service_addons').select('addon_id,service_id').in('addon_id', extras);
    if (extras.some((a) => !(links ?? []).some((l) => l.addon_id === a && i.services.includes(l.service_id)))) return { error: 'One of the extras you chose does not go with these services.' };
  }
  // A new account is made before the booking, so an email the salons already know is checked against its code before anything is saved.
  let account: 'created' | 'exists' | 'saved' | undefined;
  if (!me && i.password) {
    const { data: token, error: ce } = await sb.rpc('client_register_any', { p_salon: salon.id, p_name: name, p_email: email, p_phone: phone, p_password: i.password, p_code: i.code ?? null });
    if (ce && /code_needed/.test(ce.message)) return { error: 'Enter the code we emailed you to make your account.', code: true };
    if (ce && /account_exists/.test(ce.message)) return { error: 'You already have a Blooma account with this email. Sign in to book.', signIn: true };
    if (ce || !token) return { error: 'Could not make your account. Please try again.' };
    await setClientCookie(String(token)); account = 'created';
  }
  let { data: client } = await sb.from('clients').select('id,name,phone').eq('salon_id', salon.id).ilike('email', email.replace(/[%_]/g, '\\$&')).limit(1).maybeSingle();
  // The salon already has someone with this email. Without an account nobody has shown it is theirs, so their record is not rewritten,
  // but the salon still sees who booked: a different name or phone goes on the booking's note, and a missing phone is filled in.
  let bookedAs = '';
  if (client && account === 'created') {
    // They just proved the email is theirs (or it was new), so their record takes the details they typed.
    await sb.from('clients').update({ name, ...(phone ? { phone } : {}) }).eq('id', client.id);
  } else if (client && !me) {
    const sameName = (client.name ?? '').trim().toLowerCase() === name.toLowerCase();
    const samePhone = !phone || (client.phone ?? '').replace(/\D/g, '') === phone.replace(/\D/g, '');
    if (!sameName || !samePhone) bookedAs = `Booked online as ${name}${phone ? ', ' + phone : ''}.`;
    if (phone && !client.phone) await sb.from('clients').update({ phone }).eq('id', client.id);
  }
  if (!client) {
    const ins = await sb.from('clients').insert({ salon_id: salon.id, name, email, phone: phone || null }).select('id,name,phone').single();
    if (ins.error?.code === '23505') {
      // Two requests for the same new email at once (a double tap): the other one created the client first, so use theirs.
      ({ data: client } = await sb.from('clients').select('id,name,phone').eq('salon_id', salon.id).ilike('email', email.replace(/[%_]/g, '\\$&')).limit(1).maybeSingle());
      if (!client) return { error: 'Could not save your details. Please try again.' };
    } else if (ins.error) return { error: 'Could not save your details. Please try again.' };
    else client = ins.data;
  }
  // Ticking "send me offers" is the client's own yes to marketing messages; a birthday is only kept alongside it. Never switched off here: unsubscribing is its own link.
  if (i.marketing) {
    const bd = i.birthday ? birthdayDate(i.birthday.month, i.birthday.day) : null;
    await sb.from('clients').update({ marketing: true, ...(bd ? { birthday: bd } : {}) }).eq('id', client.id);
  }
  const { count: upcoming } = await sb.from('bookings').select('id', { count: 'exact', head: true }).eq('client_id', client.id).in('status', ['pending', 'confirmed']).gt('starts_at', new Date().toISOString());
  if ((upcoming ?? 0) >= 5) return { error: 'You already have several upcoming appointments with us. Please call the salon to book more.' };
  // Nobody can be in two chairs at once, so a time that overlaps another booking of theirs is turned down (processing time aside).
  {
    const { data: lines } = await sb.from('services').select('id,duration_min,gap_after_min,gap_min').eq('salon_id', salon.id).in('id', i.services);
    const ls = (lines ?? []).map((l) => ({ id: l.id, dur: l.duration_min, gapAfter: l.gap_after_min ?? 0, gap: l.gap_min ?? 0 }));
    const t0 = new Date(startsAt), t1 = new Date(t0.getTime() + ls.reduce((a, l) => a + l.dur, 0) * 60000);
    if (!isNaN(t0.getTime()) && (await clientClash(client.id, t0, t1, gapsOf(ls)))) return { error: 'You already have an appointment at this time. Pick another time.' };
  }
  const note = [i.notes.trim(), bookedAs].filter(Boolean).join('\n\n');
  const { data: newId, error } = await sb.rpc('create_booking', { p_salon: salon.id, p_client: client.id, p_staff: staffId, p_starts_at: startsAt, p_service_ids: i.services, p_source: 'online', p_notes: note || null, p_mode: 'public' });
  if (error) return { error: friendly(error.message) };
  const owed = typeof newId === 'string' ? await outstandingForBooking(newId).catch(() => null) : null;
  await flushOutbox();
  const { data: st } = await sb.from('staff').select('name').eq('id', staffId).maybeSingle();
  if (me) {
    account = 'saved';
    await sb.rpc('client_update', { p_account: me.id, p_name: me.name || name, p_phone: phone });
  }
  const { data: tk } = typeof newId === 'string' ? await sb.from('booking_tokens').select('token').eq('booking_id', newId).eq('purpose', 'manage_booking').maybeSingle() : { data: null };
  return { staffName: st?.name ?? '', ics: tk ? icsPath(tk.token) : undefined, account, forms: owed ? { names: owed.names, url: owed.url, ask: owed.askNames.length > 0 } : undefined };
}

export async function publicWaitlist(slug: string, i: { name: string; phone: string; serviceId: string; staffId: string }): Promise<{ error?: string }> {
  const name = i.name.trim(); let phone = i.phone.trim();
  if (!name) return { error: 'Add your name.' };
  if (name.length > 80 || phone.length > 30) return { error: 'One of the details is too long. Please shorten it and try again.' };
  if (!(await allow('wait:' + (await clientIp()), 8, 3600))) return { error: 'Too many requests from here for now. Please try again later.' };
  if (phone.replace(/\D/g, '').length < 7) return { error: 'Add a mobile number so we can reach you.' };
  const ph = checkPhone(phone, true); if (ph.error) return { error: ph.error };
  phone = ph.value;
  const sb = supabaseAdmin();
  const { data: salon } = await sb.from('salons').select('id').eq('slug', slug).maybeSingle();
  if (!salon) return { error: 'This booking page is not available.' };
  const { data: svc } = await sb.from('services').select('id').eq('id', i.serviceId).eq('salon_id', salon.id).eq('active', true).eq('online_bookable', true).maybeSingle();
  if (!svc) return { error: 'Choose a service first.' };
  let staffId: string | null = null;
  if (i.staffId && i.staffId !== 'any') { const { data: st } = await sb.from('staff').select('id').eq('id', i.staffId).eq('salon_id', salon.id).maybeSingle(); staffId = st?.id ?? null; }
  let { data: client } = await sb.from('clients').select('id').eq('salon_id', salon.id).eq('phone', phone).limit(1).maybeSingle();
  if (!client) {
    const ins = await sb.from('clients').insert({ salon_id: salon.id, name, phone }).select('id').single();
    if (ins.error) return { error: 'Could not save your details. Please try again.' };
    client = ins.data;
  }
  const { error } = await sb.from('waitlist_entries').insert({ salon_id: salon.id, client_id: client.id, service_id: svc.id, staff_id: staffId });
  if (error && error.code !== '23505') return { error: friendly(error.message) }; // already waiting for this service: nothing more to do
  return {};
}
