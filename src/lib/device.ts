import 'server-only';
import { headers } from 'next/headers';

/** A first guess at whether the visitor is on a phone, from the Client Hints header or the user agent. */
export async function isMobileRequest(): Promise<boolean> {
  const h = await headers();
  const hint = h.get('sec-ch-ua-mobile');
  if (hint) return hint.includes('?1');
  return /Mobi|Android|iPhone|iPod/i.test(h.get('user-agent') ?? '');
}
