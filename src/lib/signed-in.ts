import 'server-only';
import { cookies } from 'next/headers';

/** Whether the visitor carries a Supabase sign-in cookie. Marketing pages use this only to offer the dashboard link, so it reads
 *  the cookie instead of asking Supabase's auth server on every visit, which kept the pages slow. */
export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  return store.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'));
}
