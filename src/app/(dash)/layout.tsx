import { cookies } from 'next/headers';
import { Suspense } from 'react';
import { requireCtx } from '@/lib/session';
import { SideNav, TabBar, UnreadSync } from '@/components/Nav';
import { NewApptHost } from '@/components/NewApptHost';
import { LiveSync } from '@/components/LiveSync';
import { NewMenuHost } from '@/components/NewMenu';
import { SearchHost } from '@/components/SearchBox';
import { ThemeApply } from '@/components/Theme';
import { TerminalResume } from '@/components/TerminalResume';

type Ctx = Awaited<ReturnType<typeof requireCtx>>;

/** The unread badge streams in on its own, so it never holds the page back. */
async function LiveNav({ ctx }: { ctx: Ctx }) {
  const { count } = await ctx.sb.from('inbox_items').select('id', { count: 'exact', head: true }).or('unread.eq.true,and(status.eq.new,type.in.(request,reschedule))');
  return <><SideNav slug={ctx.salon.slug} unread={count ?? 0} role={ctx.staff.app_role} /><UnreadSync n={count ?? 0} /></>;
}

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireCtx();
  // A card payment still running on the terminal (the app was closed or reloaded mid-payment): it is reopened before anything else can be done.
  const [jar, { data: open }] = await Promise.all([
    cookies(),
    ctx.sb.from('card_payments').select('sale_id,txn_ref').eq('kind', 'terminal').eq('status', 'pending').gte('created_at', new Date(Date.now() - 6 * 3600e3).toISOString()).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  // Night mode is switched off for now: the old version only inverted the colours, which looked rough. Anyone who had it on goes back
  // to the normal colours. Bring it back once the colours have real dark versions (globals.css still holds the old filter).
  const dark = false && jar.get('theme')?.value === 'dark';
  return (
    <div className="shell">
      <ThemeApply dark={dark} />
      <Suspense fallback={<SideNav slug={ctx.salon.slug} unread={0} role={ctx.staff.app_role} />}><LiveNav ctx={ctx} /></Suspense>
      <main className="main enter">{children}</main>
      <TabBar />
      <NewApptHost />
      <NewMenuHost />
      <SearchHost />
      <LiveSync salonId={ctx.salon.id} />
      <TerminalResume open={open ? { saleId: open.sale_id as string, txn: open.txn_ref as string } : null} />
    </div>
  );
}
