import { notFound } from 'next/navigation';
import { getPublicSalon } from '@/lib/public';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { areaOf } from '../../../parts';
import { SignInView } from '../../SignInView';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Choose a new password', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };

/** Opened from the reset email. Looking at it never uses the link up; only saving a password does. */
export default async function Page({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const d = await getPublicSalon(slug);
  if (!d) notFound();
  const { data: valid } = await supabaseAdmin().rpc('client_reset_valid', { p_salon: d.salon.id, p_token: token });
  return <SignInView slug={slug} salon={d.salon.name} area={areaOf(d.salon.address ?? '')} start={valid ? 'new' : 'expired'} token={token} />;
}
