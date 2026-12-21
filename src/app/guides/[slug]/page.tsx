import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GUIDES, guide } from '@/lib/seo-pages';
import { guideMetadata, GuidePage } from '@/lib/seo-routes';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;
export function generateStaticParams() { return GUIDES.map((g) => ({ slug: g.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { return guideMetadata((await params).slug); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!guide(slug)) notFound();
  return <GuidePage slug={slug} />;
}
