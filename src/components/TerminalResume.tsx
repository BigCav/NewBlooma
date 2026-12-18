'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

/**
 * The app was opened (or reloaded) while a card payment was still running on the terminal.
 * Windcave asks that the POS goes straight back to it, with nothing else to press first (for example a signature waiting for YES / NO),
 * so the screen is covered and the sale is opened, where the payment carries on from where it was.
 * Only on a full page load: a payment started in this tab is already on screen and is left alone.
 */
export function TerminalResume({ open }: { open: { saleId: string; txn: string } | null }) {
  const path = usePathname();
  const router = useRouter();
  const first = useRef(open);
  const [going, setGoing] = useState(false);
  useEffect(() => {
    const o = first.current;
    if (!o) return;
    first.current = null;
    const sale = new URLSearchParams(window.location.search).get('sale');
    if (path === '/sales' && (!sale || sale === o.saleId)) return;
    setGoing(true);
    router.replace(`/sales?sale=${encodeURIComponent(o.saleId)}`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (going && path === '/sales') setGoing(false); }, [going, path]);
  if (!going) return null;
  return (
    <div role="alertdialog" aria-live="assertive" aria-label="Card payment in progress" style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#FFFFFF', color: '#0E1116', textAlign: 'center', fontSize: 16, fontWeight: 500 }}>
      A card payment is still in progress on the terminal. Opening it…
    </div>
  );
}
