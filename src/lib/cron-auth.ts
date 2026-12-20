import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

/** Vercel's daily runs send CRON_SECRET. The five-minute run from the database sends TICK_SECRET, which is kept in the database's vault. */
export function cronAuthorised(req: NextRequest) {
  const got = req.headers.get('authorization') ?? '';
  return [process.env.CRON_SECRET, process.env.TICK_SECRET].some((secret) => {
    if (!secret) return false;
    const want = `Bearer ${secret}`;
    return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
  });
}
