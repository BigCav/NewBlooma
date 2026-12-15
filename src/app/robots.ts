import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Search engines and AI search crawlers may read the public pages. Private pages carry a noindex tag of their own.
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];
const PRIVATE = ['/api/', '/auth/', '/manage', '/review/', '/form/', '/reply/', '/offer/', '/unsubscribe/', '/join/'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE }, ...AI_BOTS.map((userAgent) => ({ userAgent, allow: '/', disallow: PRIVATE }))],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
