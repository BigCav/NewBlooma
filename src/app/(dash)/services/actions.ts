'use server';
import { revalidatePath } from 'next/cache';
import { requireOwner, friendly } from '@/lib/session';
import { toCents } from '@/lib/format';
import { gapProblem } from '@/lib/gaps';

export type SvcInput = { id?: string; name: string; categoryId: string; dur: number; gapAfter: number; gap: number; price: string; desc: string; online: boolean; staffIds: string[]; addon: boolean; parentIds: string[] };

export async function addCategory(name: string): Promise<{ error?: string; id?: string; name?: string }> {
  const { sb, salon } = await requireOwner();
  const n = name.trim(); if (!n) return { error: 'Enter a category name.' };
  const { data: last } = await sb.from('service_categories').select('sort').order('sort', { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await sb.from('service_categories').insert({ salon_id: salon.id, name: n, sort: (last?.sort ?? 0) + 1 }).select('id,name').single();
  if (error) return { error: error.code === '23505' ? 'That category already exists.' : friendly(error.message) };
  revalidatePath('/services'); return { id: data.id, name: data.name };
}

export async function renameCategory(id: string, name: string): Promise<{ error?: string }> {
  const { sb, salon } = await requireOwner();
  const n = name.trim(); if (!n) return { error: 'Enter a category name.' };
  if (n.length > 60) return { error: 'Keep the category name under 60 characters.' };
  const { data, error } = await sb.from('service_categories').update({ name: n }).eq('id', id).eq('salon_id', salon.id).select('id');
  if (error) return { error: error.code === '23505' ? 'That category already exists.' : friendly(error.message) };
  if (!data?.length) return { error: 'That category no longer exists.' };
  revalidatePath('/services'); return {};
}

/** Only a category with no services can be removed, so nothing is ever orphaned. */
export async function deleteCategory(id: string): Promise<{ error?: string }> {
  const { sb, salon } = await requireOwner();
  const { count } = await sb.from('services').select('id', { count: 'exact', head: true }).eq('category_id', id).eq('salon_id', salon.id).eq('active', true);
  if ((count ?? 0) > 0) return { error: `Move or remove its ${count} service${count === 1 ? '' : 's'} first.` };
  const { error } = await sb.from('service_categories').delete().eq('id', id).eq('salon_id', salon.id);
  if (error) return { error: error.code === '23503' ? 'Past bookings still use this category, so it cannot be removed. Rename it instead.' : friendly(error.message) };
  revalidatePath('/services'); return {};
}

export async function saveService(i: SvcInput): Promise<{ error?: string; id?: string; created?: boolean }> {
  const { sb, salon } = await requireOwner();
  const name = i.name.trim();
  const cents = toCents(i.price);
  if (!name) return { error: 'Give the service a name.' };
  if (cents < 1) return { error: 'Enter a price above zero, like 45 or 45.50.' };
  // An add-on has no category of its own: it sits with the first service it is offered with.
  let categoryId = i.categoryId;
  if (i.addon) {
    const { data: par } = await sb.from('services').select('category_id').eq('id', i.parentIds[0] ?? '').maybeSingle();
    if (par?.category_id) categoryId = par.category_id;
  }
  if (!categoryId) return { error: 'Choose a category.' };
  if (!(i.dur > 0)) return { error: 'Choose how long it takes.' };
  if (i.gap || i.gapAfter) { const why = gapProblem(i.dur, i.gapAfter, i.gap); if (why) return { error: why }; }
  if (i.addon && !i.parentIds.length) return { error: 'Choose at least one service this add-on goes with.' };
  // Alone in the salon there is no one to choose: the service is theirs.
  if (!i.addon && !i.staffIds.length) {
    const { data: only } = await sb.from('staff').select('id').eq('active', true);
    if (only?.length === 1) i = { ...i, staffIds: [only[0].id] };
  }
  if (!i.addon && !i.staffIds.length) return { error: 'Choose who does this service, so clients can book it.' };
  const row = { salon_id: salon.id, category_id: categoryId, name, description: i.desc.trim() || null, duration_min: i.dur, gap_after_min: i.gapAfter, gap_min: i.gap, price_cents: cents, online_bookable: i.online, is_addon: i.addon };
  let id = i.id;
  if (id) {
    const { error } = await sb.from('services').update(row).eq('id', id); if (error) return { error: friendly(error.message) };
  } else {
    const { data, error } = await sb.from('services').insert(row).select('id').single(); if (error) return { error: friendly(error.message) };
    id = data.id;
  }
  const { error: de } = await sb.from('service_staff').delete().eq('service_id', id!);
  if (de) return { error: friendly(de.message) };
  const { error: ae } = await sb.from('service_addons').delete().eq('addon_id', id!);
  if (ae) return { error: friendly(ae.message) };
  if (i.addon) {
    const parents = i.parentIds.filter((p) => p !== id);
    if (!parents.length) return { error: 'Choose at least one service this add-on goes with.' };
    const { error } = await sb.from('service_addons').insert(parents.map((service_id) => ({ addon_id: id!, service_id })));
    if (error) return { error: friendly(error.message) };
  } else if (i.staffIds.length) {
    const { error } = await sb.from('service_staff').insert(i.staffIds.map((staff_id) => ({ service_id: id!, staff_id })));
    if (error) return { error: friendly(error.message) };
  }
  revalidatePath('/services'); revalidatePath('/calendar');
  return { id, created: !i.id };
}

/** Removes a service. If past bookings or sales still use it, it is archived instead so history stays intact. */
export async function deleteService(id: string): Promise<{ error?: string; archived?: boolean }> {
  const { sb } = await requireOwner();
  const { error } = await sb.from('services').delete().eq('id', id);
  if (error) {
    const { error: e2 } = await sb.from('services').update({ active: false, online_bookable: false }).eq('id', id);
    if (e2) return { error: friendly(e2.message) };
    revalidatePath('/services'); revalidatePath('/calendar'); return { archived: true };
  }
  revalidatePath('/services'); revalidatePath('/calendar'); return {};
}
