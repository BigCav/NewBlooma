import { NextResponse, type NextRequest } from 'next/server';
import { cronAuthorised } from '@/lib/cron-auth';
import { processOutbox } from '@/lib/notify';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const maxDuration = 60;

/**
 * Runs every five minutes (a database schedule calls it; Vercel's own schedule here only allows once a day). It queues reminders that have
 * come due, so the 24 hour and 2 hour reminders go out on time, and sends whatever is waiting, so nothing sits until the evening run.
 */
/** The database's own schedule sends a token kept only in its vault; the database checks it, so the token never leaves it. */
async function fromDatabase(req: NextRequest, sb: ReturnType<typeof supabaseAdmin>) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (token.length < 32) return false;
  const { data } = await sb.rpc('tick_token_ok' as any, { p_token: token } as any);
  return data === true;
}

export async function GET(req: NextRequest) {
  const sb = supabaseAdmin();
  if (!cronAuthorised(req) && !(await fromDatabase(req, sb))) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const [rem, off] = await Promise.all([sb.rpc('enqueue_reminders'), sb.rpc('expire_offers')]);
  const stats = { reminders_queued: rem.data ?? 0, offers_expired: off.data ?? 0, sent: 0, failed: 0, skipped: 0, errors: [rem.error?.message, off.error?.message].filter(Boolean) };
  const stop = Date.now() + 40_000;
  for (;;) {
    const s = await processOutbox();
    stats.sent += s.sent; stats.failed += s.failed; stats.skipped += s.skipped;
    if (s.sent + s.failed + s.skipped === 0 || Date.now() > stop) break;
  }
  return NextResponse.json(stats);
}
