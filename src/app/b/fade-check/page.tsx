// TEMPORARY (test builds only, removed before going live): the admin's phone screens with sample rows, to check the fade edges without signing in.
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { FadeCheck } from './FadeCheck';

export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const host = (await headers()).get('host') || '';
  if (!host.endsWith('.vercel.app')) notFound();
  return <FadeCheck v={(await searchParams).v || 'page'} />;
}
