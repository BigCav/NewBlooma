import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** The signed-in person's own access token, which the live connection needs to prove who is listening. The session itself is kept fresh by the middleware, in one place. */
export async function GET() {
  const { data } = await (await supabaseServer()).auth.getSession();
  const s = data.session;
  return NextResponse.json(s ? { token: s.access_token, exp: s.expires_at ?? 0 } : { token: null, exp: 0 }, { headers: { 'Cache-Control': 'private, no-store' } });
}
