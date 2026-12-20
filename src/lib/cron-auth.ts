import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

/** Vercel's daily runs send CRON_SECRET. (TICK_SECRET is optional; the five-minute run is checked by the database itself, see /api/cron/tick.) */
export function cronAuthorised(req: NextRequest) {
  const got = req.headers.get('authorization') ?? '';
  return [process.env.CRON_SECRET, process.env.TICK_SECRET].some((secret) => {
    if (!secret) return false;
    const want = `Bearer ${secret}`;
    return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
  });
}
