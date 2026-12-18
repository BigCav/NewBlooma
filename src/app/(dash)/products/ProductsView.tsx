'use client';
// 1:1 conversion of the prototype's Products.dc.html and MobileProducts.dc.html. Markup and style strings are kept as written;
// only the {{ }} holes are real data and handlers are real server actions.
import { BottomSheet } from '@/components/BottomSheet';
import { rootCls } from '@/components/drawer';
import { useNewParam } from '@/components/useNewParam';
import { dollars } from '@/lib/format';
import { plural } from '@/lib/display';
import { initialsOf } from '@/lib/people';
import { BLACK, Chip, DESK_LIST, FilterChip, Icon, Note, Notice, ROW_LIST, Stat, Empty, StatCard, DESK_FRAME, PHONE_FRAME } from '@/components/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { MobileHeader, MobileTabs, PageHeader } from '@/components/Chrome';
import { DeskTable, Lead, useSorted, type Col } from '@/components/DeskTable';
import { S } from '../calendar/pickers';
import { ActiveFilter, FilterButton, FilterSheet } from '@/components/FilterBits';
import { adjustStock, createProduct, removeProduct, saveProduct } from './actions';
import { ProductBody } from './ProductFlow';
import { FILTERS, STATUS, toneOf, type ProductRow } from './shared';

type Props = { rows: ProductRow[]; cats: string[]; /** Adding, editing, restocking and removing products is the owner's; a stylist can look at what is in stock. */ canEdit: boolean };
type Mode = 'view' | 'restock' | 'edit' | 'new';

function useProducts(props: Props) {
  const router = useRouter();
  const [busy, startT] = useTransition();
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:767px)');
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const mobile = true; // desktop edits in the same drawer
  const [stock, setStock] = useState<Record<string, number>>({});
  useEffect(() => { setStock({}); }, [props.rows]);
  const rows = props.rows.map((p) => {
    const n = stock[p.id] ?? p.stock;
    const status = n === 0 ? 'Out of stock' : n <= p.reorder ? 'Low stock' : 'In stock';
    return { ...p, stock: n, status } as ProductRow;
  });
  const blankNew = () => ({ name: '', brand: '', cat: props.cats[0] ?? '', price: '', stock: '', reorder: '6' });
  const [selectedId, setSelectedId] = useState<string | null>(rows[0]?.id ?? null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<Mode>('view');
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [qty, setQty] = useState(12);
  const [ef, setEf] = useState({ name: '', brand: '', price: '', reorder: '' });
  const [nf, setNf] = useState(blankNew());
  const [confirmDel, setConfirmDel] = useState(false);
  const sel = rows.find((p) => p.id === selectedId) ?? rows[0] ?? null;

  const pick = (id: string) => { setSelectedId(id); setMode('view'); setNotice(''); setError(''); setOpen(true); };
  const nudge = (p: ProductRow, d: number) => {
    const next = Math.max(0, p.stock + d); if (next === p.stock) return;
    setStock((s) => ({ ...s, [p.id]: next }));
    startT(async () => { const r = await adjustStock(p.id, d); if (r.error) { setError(r.error); setStock((s) => { const y = { ...s }; delete y[p.id]; return y; }); } else router.refresh(); });
  };
  const restock = () => { if (!sel) return; startT(async () => { const r = await adjustStock(sel.id, qty, `Added ${plural(qty, 'unit')}`); if (r.error) { setError(r.error); return; } setMode('view'); setError(''); setNotice(r.notice ?? ''); router.refresh(); }); };
  const saveEdit = () => { if (!sel) return; startT(async () => { const r = await saveProduct(sel.id, ef); if (r.error) { setError(r.error); return; } setMode('view'); setError(''); setNotice(r.notice ?? ''); router.refresh(); }); };
  const create = () => startT(async () => {
    const r = await createProduct(nf);
    if (r.error) { setError(r.error); return; }
    setSelectedId(r.id ?? null); setFilter('all'); setMode('view'); setNf(blankNew()); setError(''); setNotice(r.notice ?? ''); setOpen(mobile); router.refresh();
  });
  const cancel = () => { setMode('view'); setError(''); setConfirmDel(false); setOpen(mobile ? mode !== 'new' : false); };
  const remove = () => { if (!sel) return; startT(async () => { const r = await removeProduct(sel.id); if (r.error) { setError(r.error); return; } setConfirmDel(false); setSelectedId(null); setMode('view'); setError(''); setNotice(r.notice ?? ''); setOpen(false); router.refresh(); }); };
  const sq = query.trim().toLowerCase();
  const list = rows.filter((p) => (filter === 'all' || p.status === filter) && (!sq || (p.name + ' ' + p.brand + ' ' + p.cat + ' ' + p.sku).toLowerCase().includes(sq)));
  return { ...props, busy, narrow, rows, list, sel, filter, setFilter, query, setQuery, mode, setMode, open, notice, setNotice, error, setError, qty, setQty, ef, setEf, nf, setNf,
    pick, nudge, restock, saveEdit, create, cancel, remove, confirmDel, setConfirmDel, close: () => { setOpen(false); setMode('view'); setError(''); },
    openNew: () => { setMode('new'); setNf(blankNew()); setError(''); setNotice(''); setOpen(true); },
    openRestock: () => { setMode('restock'); setQty(12); setError(''); setNotice(''); },
    openEdit: () => { if (!sel) return; setConfirmDel(false); setMode('edit'); setEf({ name: sel.name, brand: sel.brand, price: String(sel.priceCents / 100), reorder: String(sel.reorder) }); setError(''); setNotice(''); },
    low: rows.filter((p) => p.status === 'Low stock').length, out: rows.filter((p) => p.status === 'Out of stock').length };
}
type C = ReturnType<typeof useProducts>;
export type ProductsCtl = C;

const tile = (c: C, cat: string, size: number, r: number, fs: number) => { const t = toneOf(c.cats, cat); return `flex:0 0 ${size}px;width:${size}px;height:${size}px;border-radius:${r}px;display:flex;align-items:center;justify-content:center;font-size:${fs}px;font-weight:600;background:${t.bg};color:${t.fg}`; };


const cols = (c: C): Col<ProductRow>[] => [
  { id: 'name', label: 'Product', flex: 2.6, min: 130, sort: 'text', value: (p) => p.name, cell: (p) => <Lead pic={<span style={S(tile(c, p.cat, 40, 12, 13))}>{initialsOf(p.name)}</span>} name={p.name} sub={p.brand} /> },
  { id: 'cat', label: 'Category', flex: 1, min: 64, clip: true, sort: 'text', value: (p) => p.cat, cell: (p) => p.cat },
  { id: 'price', label: 'Price', flex: 0.8, min: 56, sort: 'number', value: (p) => p.priceCents, cell: (p) => dollars(p.priceCents) },
  { id: 'stock', label: 'In stock', flex: 0.8, min: 54, sort: 'number', value: (p) => p.stock, cell: (p) => p.stock, css: 'font-weight:500' },
  { id: 'sold', label: 'Sold this week', flex: 1, min: 62, sort: 'number', value: (p) => p.sold, cell: (p) => p.sold },
  { id: 'status', label: 'Status', flex: 1.1, min: 96, sort: 'rank', value: (p) => ['Out of stock', 'Low stock', 'In stock'].indexOf(p.status), cell: (p) => <Chip tone={STATUS[p.status].tone}>{p.status}</Chip> },
];

function Desktop({ c }: { c: C }) {
  const list = cols(c), sorted = useSorted(c.list, list);
  const stat = (label: string, v: number) => <Stat label={label} value={v} />;
  return (
    <div className="only-d d-cal cal-root desk-frame" style={S(DESK_FRAME)}>
      <PageHeader title="Products" subtitle={plural(c.rows.length, 'product') + (c.low ? `, ${c.low} low on stock` : '')} query={c.query} onQuery={c.setQuery} placeholder="Search products" actionLabel="New product" onAction={c.openNew} showAction={c.canEdit} />
      <section aria-label="Stock at a glance" style={S('display:flex;flex-wrap:wrap;gap:20px 64px')}>{stat('Products', c.rows.length)}{stat('Low stock', c.low)}{stat('Out of stock', c.out)}</section>
      {!!c.notice && !c.open && <Notice>{c.notice}</Notice>}
      <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:20px')}>
        <section aria-label="Product list" style={S(DESK_LIST)}>
          <div style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid #E6E8EC')}>
            <div role="group" aria-label="Filter products" style={S('display:flex;flex-wrap:wrap;gap:8px')}>{FILTERS.map((f) => <FilterChip key={f.id} on={c.filter === f.id} onClick={() => c.setFilter(f.id)}>{f.label}</FilterChip>)}</div>
            <span style={S('color:#5E6673;font-size:13px')}>{`Showing ${c.list.length} of ${c.rows.length}`}</span>
          </div>
          <DeskTable cols={list} sorted={sorted} onPick={c.pick} isOn={(p) => c.open && c.sel?.id === p.id} label={(p) => `${p.name}, ${p.brand}, ${p.stock} in stock, ${p.status}`} />
          {c.list.length === 0 && (c.rows.length === 0 ? <Empty inList icon="products" title="No products yet" body="Add the retail products you sell so you can track stock and add them to sales." action={c.canEdit ? 'New product' : undefined} onAction={c.openNew} /> : <Note inList>{c.query.trim() ? `Nothing matches "${c.query.trim()}".` : 'No products match this filter.'}</Note>)}
        </section>
      </div>
      {c.open && <Mobile c={c} drawer />}
    </div>
  );
}

function Mobile({ c, drawer }: { c: C; drawer?: boolean }) {
  const [fopen, setFopen] = useState(false);
  const stat = (label: string, v: number) => <StatCard key={label} label={label} value={v} tint={label !== 'Products' && v > 0} />;
  return (
    <div className={rootCls(drawer)} style={S(PHONE_FRAME)}>
      <MobileHeader title="Products" subtitle={plural(c.rows.length, 'product') + (c.low ? `, ${c.low} low on stock` : '')} query={c.query} onQuery={c.setQuery} placeholder="Search products" />
      <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:0 20px 20px;display:flex;flex-direction:column;gap:20px')}>
        <section aria-label="Stock at a glance" style={S('display:flex;gap:12px')}>{stat('Products', c.rows.length)}{stat('Low stock', c.low)}{stat('Out of stock', c.out)}</section>
        {!!c.notice && !c.open && <Notice>{c.notice}</Notice>}
        <div style={S('display:flex;gap:10px')}>
          <FilterButton onClick={() => setFopen(true)} active={c.filter !== 'all'} label="Filter products" />
          {c.canEdit && <button onClick={c.openNew} style={S(BLACK + ';gap:8px')}>
            <Icon name="plus" color="#FFFFFF" />
            New product
          </button>}
        </div>
        {c.filter !== 'all' && <ActiveFilter label={FILTERS.find((f) => f.id === c.filter)?.label ?? ''} onClear={() => c.setFilter('all')} />}
        {c.list.length > 0 && (
          <ul style={S(ROW_LIST)}>
            {c.list.map((p) => (
              <li key={p.id}>
                <button onClick={() => c.pick(p.id)} aria-label={`${p.name}, ${p.brand}, ${p.stock} in stock, ${p.status}`} style={S('display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:68px;padding:10px 16px;border:0;border-bottom:1px solid #EEF0F3;background:transparent;text-align:left;font:inherit;color:#0E1116;cursor:pointer')}>
                  <span style={S(tile(c, p.cat, 40, 12, 13))}>{initialsOf(p.name)}</span>
                  <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{p.name}</span><span style={S('display:block;font-size:13px;color:#5E6673;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{p.brand}, {dollars(p.priceCents)}</span></span>
                  <span style={S('flex:0 0 auto;text-align:right')}><span style={S('display:block;font-size:15px;font-weight:600')}>{p.stock}</span><span style={S('display:block;margin-top:2px')}><Chip tone={STATUS[p.status].tone}>{p.status}</Chip></span></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {c.list.length === 0 && (c.rows.length === 0 ? <Empty icon="products" title="No products yet" body="Add the retail products you sell so you can track stock and add them to sales." action={c.canEdit ? 'New product' : undefined} onAction={c.openNew} /> : <p style={S('margin:0;text-align:center;color:#5E6673;font-size:14px')}>{c.query.trim() ? `Nothing matches "${c.query.trim()}".` : `No products are ${c.filter.toLowerCase()}.`}</p>)}
      </main>
      <MobileTabs active="more" />
      {fopen && <FilterSheet title="Filter products" options={FILTERS} value={c.filter} onPick={c.setFilter} onClose={() => setFopen(false)} />}
      {c.open && (
        <BottomSheet label="Product details" onClose={c.close} backdropLabel="Close details" gap={18} handle={false}>
            <ProductBody key={c.mode + (c.sel?.id ?? 'new')} c={c} />
          </BottomSheet>
      )}
    </div>
  );
}

export function ProductsView(props: Props) {
  const c = useProducts(props);
  useNewParam(() => { if (c.canEdit) c.openNew(); });
  return (<>
    {c.narrow !== false && <Mobile c={c} />}
    {c.narrow !== true && <Desktop c={c} />}
  </>);
}
