import { redirect } from 'next/navigation';
import { cache } from 'react';
import { supabaseServer } from '@/lib/supabase/server';

export type Ctx = {
  sb: Awaited<ReturnType<typeof supabaseServer>>;
  userId: string;
  staff: { id: string; name: string; app_role: 'owner' | 'stylist' | 'reception'; salon_id: string };
  salon: { id: string; name: string; slug: string; timezone: string; currency: string };
  settings: Record<string, any>;
};

/** Signed-in staff member with a salon. Redirects otherwise (a login without a salon goes to setup). Customers are not here at all: their accounts are separate (lib/client-auth), so one email can have both. Cached per request, so the layout and the page share one lookup. */
export const requireCtx = cache(async (): Promise<Ctx> => {
  const sb = await supabaseServer();
  // The middleware already verified the session with Supabase; getClaims checks the JWT locally (no extra network trip).
  const { data: claims } = await sb.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) redirect('/sign-in');
  // Two round trips: staff + salon together, then settings.
  const { data: row } = await sb.from('staff').select('id,name,app_role,salon_id,salons(id,name,slug,timezone,currency)').eq('user_id', uid).eq('active', true).maybeSingle();
  if (!row) redirect('/setup');
  const { data: settings } = await sb.from('salon_settings').select('*').eq('salon_id', row.salon_id).single();
  const { salons: salon, ...staff } = row as any;
  return { sb, userId: uid, staff: staff as Ctx['staff'], salon: salon, settings: settings ?? {} };
});

export async function requireOwner() {
  const c = await requireCtx();
  if (c.staff.app_role !== 'owner') redirect('/calendar');
  return c;
}

/** A card terminal payment (or refund) of this salon. The terminal routes look payments up with full access, so they check this first: a reference from another salon gets nothing. */
export async function ownsTxn(txn: string): Promise<boolean> {
  const { sb } = await requireCtx();
  const { data } = await sb.from('card_payments').select('id').eq('txn_ref', txn).maybeSingle();
  return !!data;
}

/** Turn a Postgres error into a short human message. */
export function friendly(msg?: string | null) {
  if (!msg) return 'Something went wrong';
  const map: Record<string, string> = {
    slot_unavailable: 'That time is no longer available.', forbidden: 'You do not have access to that.', owner_only: 'Only the owner can do that.',
    already_has_salon: 'This account already has a salon.', invalid_timezone: 'Pick a valid timezone.', sale_already_exists: 'This appointment already has a sale.',
    empty_sale: 'Add at least one service or product.', no_client: 'A package can only be used on a sale with a client.', gift_card_insufficient: 'Gift card balance is too low.', gift_card_not_found: 'Gift card not found.',
    method_disabled: 'That payment method is switched off in Settings.', staff_cannot_perform: 'That team member does not offer these services.', booking_has_sale: 'This appointment already has a sale, so it stays with the same team member.', invalid_length: 'Choose a length between 5 minutes and 12 hours.',
    price_not_editable: 'This sale has more than one service, so its price can only be changed on the appointment.', client_required: 'Add the client\'s name.',
    booking_not_found: 'That booking no longer exists.', invalid_repeat: 'Choose dates within the next two years.', services_gap_check: 'The processing time does not fit in the length of the service.', booking_not_editable: 'This booking can no longer be changed.', booking_needs_service: 'Keep at least one service on the booking.',
    service_not_found: 'That service is no longer available.', card_payment_in_progress: 'A card payment is in progress for this sale.', sale_not_pending: 'This sale is already settled.', invalid_discount: 'Enter a valid discount.', discount_too_large: 'The discount has to be less than the sale total.', remove_discount_first: 'Remove the discount before changing this price.', invalid_price: 'Enter a price above zero, like 45 or 45.50.', insufficient_stock: 'There is not enough stock of that product.', invalid_product: 'That product is no longer available.', package_not_found: 'That package is no longer available.', package_not_paid: 'That package has not been paid for yet.', package_expired: 'That package has expired.', package_used_up: 'That package has no visits left.', package_service_not_on_sale: 'That package is for a service that is not on this sale.', package_partly_used: 'Some of this package has been used, so it cannot be refunded. Refund those visits first.', package_needs_zero_total: 'This sale still has something to pay.',
  };
  for (const k of Object.keys(map)) if (msg.includes(k)) return map[k];
  if (msg.includes('duplicate key') && msg.includes('slug')) return 'That web address is taken. Try another.';
  if (msg.includes('bookings_no_overlap') || msg.includes('exclusion')) return 'That team member is already booked then.';
  return msg;
}
