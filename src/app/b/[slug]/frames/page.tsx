// Test copies only: the salon page (or another page under it) at three phone widths side by side, for checking layout before release.
// It does not exist on the live site.
import { notFound } from 'next/navigation';

export const metadata = { robots: { index: false, follow: false } };

export default async function Frames({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string; h?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound();
  const { slug } = await params;
  const sp = await searchParams;
  const sub = sp.p && /^\/[\w\-/?=&.]*$/.test(sp.p) ? sp.p : '';
  const h = Math.min(Math.max(Number(sp.h) || 780, 500), 960);
  return (
    <div style={{ display: 'flex', gap: 16, padding: 8, background: '#C9CED6', alignItems: 'flex-start' }}>
      {[360, 390, 430].map((w) => (
        <div key={w} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ font: '12px system-ui' }}>{w}px</span>
          <iframe title={w + 'px'} src={`/b/${slug}${sub}`} style={{ width: w, height: h, border: 0, background: '#fff' }} />
        </div>
      ))}
    </div>
  );
}
