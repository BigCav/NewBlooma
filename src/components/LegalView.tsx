import Link from 'next/link';
import type { CSSProperties } from 'react';
import { LEGAL_UPDATED, type Part, type Section } from '@/lib/legal-content';

const root: CSSProperties = { boxSizing: 'border-box', background: '#F4F5F7', color: '#0E1116', fontFamily: 'var(--font-geist-sans),system-ui,sans-serif', fontSize: 14, lineHeight: 1.4, minHeight: '100vh' };
const wrap: CSSProperties = { boxSizing: 'border-box', display: 'flex', flexDirection: 'column', maxWidth: 820, margin: '0 auto', padding: '24px 24px 64px', gap: 48 };
const navLink: CSSProperties = { display: 'flex', alignItems: 'center', height: 44, padding: '0 14px', color: '#0E1116', fontSize: 14.5, fontWeight: 500, textDecoration: 'none' };
const p: CSSProperties = { margin: 0, color: '#3A414C', fontSize: 16, lineHeight: 1.6 };
const gapStyle: CSSProperties = { background: '#FFF4E5', color: '#7A4204', borderRadius: 6, padding: '2px 6px', fontWeight: 600 };

const Gap = ({ text }: { text: string }) => <mark style={gapStyle}>[To fill in: {text}]</mark>;

function Body({ part }: { part: Part }) {
  if (typeof part === 'string') return <p style={p}>{part}</p>;
  if ('gap' in part) return <p style={p}><Gap text={part.gap} /></p>;
  return (
    <ul style={{ ...p, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {part.list.map((item, i) => <li key={i}>{typeof item === 'string' ? item : <Gap text={item.gap} />}</li>)}
    </ul>
  );
}

export function LegalView({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <div style={root}>
      <div style={wrap}>
        <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <Link href="/" aria-label="Blooma home" style={{ color: '#0E1116', textDecoration: 'none', fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em' }}>Blooma</Link>
          <nav aria-label="Main" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Link href="/pricing" style={navLink}>Pricing</Link>
            <Link href="/sign-in" style={navLink}>Sign in</Link>
          </nav>
        </header>
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 44, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-0.035em' }}>{title}</h1>
          <p style={{ ...p, color: '#5E6673', fontSize: 15 }}>Last updated {LEGAL_UPDATED}</p>
          <p style={p}>{intro}</p>
        </section>
        {sections.map((s) => (
          <section key={s.h} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600, letterSpacing: '-0.02em' }}>{s.h}</h2>
            {s.parts.map((part, i) => <Body key={i} part={part} />)}
          </section>
        ))}
        <footer style={{ display: 'flex', flexWrap: 'wrap', gap: 20, color: '#5E6673', fontSize: 13.5 }}>
          <Link href="/" style={{ color: '#5E6673', textDecoration: 'none' }}>Home</Link>
          <Link href="/pricing" style={{ color: '#5E6673', textDecoration: 'none' }}>Pricing</Link>
          <Link href="/privacy" style={{ color: '#5E6673', textDecoration: 'none' }}>Privacy</Link>
          <Link href="/terms" style={{ color: '#5E6673', textDecoration: 'none' }}>Terms</Link>
        </footer>
      </div>
    </div>
  );
}
