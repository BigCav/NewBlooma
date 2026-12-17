'use server';
import { dayInfo } from '@/lib/cal';
import { ymd, time12 } from '@/lib/format';
import type { News } from '@/lib/live';
import { firstName } from '@/lib/people';
import { requireCtx } from '@/lib/session';

/** What just arrived in the inbox, for the message on screen. Read as the signed-in person, so only their own salon's items come back. */
export async function loadNews(ids: string[]): Promise<News[]> {
  const want = (Array.isArray(ids) ? ids : []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 20);
  if (!want.length) return [];
  const { sb, salon } = await requireCtx(), tz = salon.timezone, today = ymd(new Date(), tz);
  const { data } = await sb.from('inbox_items').select('id,type,status,unread,booking_id,clients(name),bookings(starts_at,status,staff(name))').in('id', want).eq('unread', true);
  return ((data ?? []) as any[]).map((i) => {
    const b = i.bookings, day = b ? ymd(b.starts_at, tz) : '';
    const live = b && !['cancelled', 'no_show'].includes(b.status) && ['booking', 'request', 'reschedule'].includes(i.type);
    return {
      type: i.type, who: firstName(i.clients?.name, 'A client'), moved: i.type === 'reschedule' && i.status === 'handled',
      when: b ? `${day === today ? 'today' : dayInfo(day).short} at ${time12(b.starts_at, tz)}` : '', staff: firstName(b?.staff?.name, ''),
      href: live ? `/calendar?d=${day}&b=${i.booking_id}` : '/inbox',
    };
  });
}
