// Server side of the search landing pages and guides: metadata, structured data and the signed-in / phone guesses the views need.
import type { Metadata } from 'next';
import { GuideView, GuidesView, LandingView } from '@/components/HomeView';
import { JsonLd } from '@/components/JsonLd';
import { hasSession } from '@/lib/signed-in';
import { isMobileRequest } from '@/lib/device';
import { faqJsonLd } from '@/lib/marketing-content';
import { graph, ORG_ID, software } from '@/lib/schema';
import { GUIDES, guide, landing } from '@/lib/seo-pages';
import { SITE_NAME, SITE_URL, share } from '@/lib/site';

const crumbs = (items: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path })) });
const indexed = { index: true, follow: true };
const nz = { '@type': 'Country', name: 'New Zealand' };

export function landingMetadata(path: string): Metadata {
  const l = landing(path);
  return { title: l.title, description: l.description, alternates: { canonical: path }, robots: indexed, ...share(`${l.title} · ${SITE_NAME}`, l.description, path) };
}
export async function LandingPage({ path }: { path: string }) {
  const l = landing(path);
  return <>
    <JsonLd data={graph(software({ areaServed: nz }), crumbs([['Home', '/'], [l.crumb, path]]), faqJsonLd(l.faq))} />
    <LandingView path={path} dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}

export function guideMetadata(slug: string): Metadata {
  const g = guide(slug);
  if (!g) return {};
  const path = '/guides/' + slug;
  const s = share(`${g.title} · ${SITE_NAME}`, g.description, path);
  return { title: g.title, description: g.description, alternates: { canonical: path }, robots: indexed, ...s, openGraph: { ...s.openGraph, type: 'article', publishedTime: g.published, modifiedTime: g.updated } };
}
export async function GuidePage({ slug }: { slug: string }) {
  const g = guide(slug)!;
  const url = SITE_URL + '/guides/' + slug;
  const article = { '@type': 'Article', '@id': url + '#article', headline: g.title, description: g.description, url, mainEntityOfPage: url, inLanguage: 'en-NZ', datePublished: g.published, dateModified: g.updated, image: SITE_URL + '/landing-dashboard.jpg', author: { '@id': ORG_ID }, publisher: { '@id': ORG_ID } };
  const org = { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL + '/' };
  return <>
    <JsonLd data={graph(article, org, crumbs([['Home', '/'], ['Guides', '/guides'], [g.title, '/guides/' + slug]]), faqJsonLd(g.faq))} />
    <GuideView slug={slug} dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}

const GUIDES_TITLE = 'Guides for Salons, Spas and Barbers';
const GUIDES_DESC = 'Plain advice for New Zealand salons, spas and barbers: reducing no-shows, setting up online booking, switching booking software, and selling gift cards and packages.';
export function guidesMetadata(): Metadata {
  return { title: GUIDES_TITLE, description: GUIDES_DESC, alternates: { canonical: '/guides' }, robots: indexed, ...share(`${GUIDES_TITLE} · ${SITE_NAME}`, GUIDES_DESC, '/guides') };
}
export async function GuidesPage() {
  const list = { '@type': 'CollectionPage', name: GUIDES_TITLE, url: SITE_URL + '/guides', description: GUIDES_DESC, mainEntity: { '@type': 'ItemList', itemListElement: GUIDES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE_URL + '/guides/' + g.slug, name: g.title })) } };
  return <>
    <JsonLd data={graph(list, crumbs([['Home', '/'], ['Guides', '/guides']]))} />
    <GuidesView dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}
