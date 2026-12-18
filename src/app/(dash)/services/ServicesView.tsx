'use client';
// 1:1 conversion of the prototype's Services.dc.html and MobileServices.dc.html. Markup and style strings are kept as written;
// only the {{ }} holes are real data and handlers are real server actions. Added for production: who performs a service, new categories.
import { BottomSheet } from '@/components/BottomSheet';
import { dollars, toCents } from '@/lib/format';
import { duration } from '@/lib/display';
import { gapProblem } from '@/lib/gaps';
import { initialsOf } from '@/lib/people';
import { BLACK, Chip, DESK_LIST, FilterChip, Icon, Note, Notice, ROW_LIST, Stat, Empty, StatCard, DESK_FRAME, PHONE_FRAME } from '@/components/ui';
import { plural } from '@/lib/display';
import { rootCls } from '@/components/drawer';
import { useNewParam } from '@/components/useNewParam';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { MobileHeader, MobileTabs, PageHeader } from '@/components/Chrome';
import { DeskTable, Lead, useSorted, type Col } from '@/components/DeskTable';
import { S } from '../calendar/pickers';
import { ServiceFlow } from './ServiceFlow';
import { categoryTone } from '../products/shared';
import { ActiveFilter, FilterButton, FilterSheet } from '@/components/FilterBits';
import { addCategory, deleteCategory, deleteService, renameCategory, saveService } from './actions';

export type SvcRow = { id: string; name: string; desc: string; catId: string; cat: string; catIdx: number; dur: number; gapAfter: number; gap: number; priceCents: number; online: boolean; staffIds: string[]; addon: boolean; parentIds: string[] };
type Props = { services: SvcRow[]; cats: { id: string; name: string }[]; team: { id: string; name: string }[]; canEdit: boolean };
/** `wait`: it has processing time, `gapAfter` minutes in and `gap` minutes long. */
type Draft = { name: string; catId: string; dur: number; wait: boolean; gapAfter: number; gap: number; price: string; desc: string; online: boolean; staff: string[]; addon: boolean; parents: string[] };

const DURS = [15, 30, 45, 60, 75, 90, 120, 150, 180];
const draftOf = (s: SvcRow): Draft => ({ name: s.name, catId: s.catId, dur: s.dur, wait: s.gap > 0, gapAfter: s.gapAfter, gap: s.gap, price: String(s.priceCents / 100), desc: s.desc, online: s.online, staff: s.staffIds.slice(), addon: s.addon, parents: s.parentIds.slice() });

function useServices(props: Props) {
  const router = useRouter();
  const [busy, startT] = useTransition();
  const { services, team } = props;
  const [extraCats, setExtraCats] = useState<{ id: string; name: string }[]>([]);
  const cats = [...props.cats, ...extraCats.filter((e) => !props.cats.some((c) => c.id === e.id))];
  const blank = (): Draft => ({ name: '', catId: cats[0]?.id ?? '', dur: 60, wait: false, gapAfter: 0, gap: 0, price: '', desc: '', online: true, staff: team.length === 1 ? [team[0].id] : [], addon: false, parents: [] });
  const [selectedId, setSelectedId] = useState<string | null>(services[0]?.id ?? null);
  const [mode, setMode] = useState<'edit' | 'new'>(services.length ? 'edit' : 'new');
  const [draft, setDraft] = useState<Draft>(services[0] ? draftOf(services[0]) : blank());
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [nc, setNc] = useState<{ open: boolean; name: string }>({ open: false, name: '' });
  const [ce, setCe] = useState<{ mode: '' | 'rename' | 'remove'; name: string }>({ mode: '', name: '' });
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:767px)');
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setDraft((d) => ({ ...d, [k]: v })); setError(''); setNotice(''); };
  const select = (id: string) => { const s = services.find((x) => x.id === id); if (!s) return; setSelectedId(id); setMode('edit'); setDraft(draftOf(s)); setConfirm(false); setError(''); setNotice(''); setOpen(true); setNc({ open: false, name: '' }); };
  // ?s= opens that service (the search box's links; `o` makes each one new, so the same service can be opened again).
  const sp = useSearchParams(), askedFor = sp.get('s'), openKey = sp.get('o');
  useEffect(() => { if (askedFor) { setFilter('all'); setQuery(''); select(askedFor); } }, [askedFor, openKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const startNew = () => { setSelectedId(null); setMode('new'); setDraft(blank()); setConfirm(false); setError(''); setNotice(''); setOpen(true); setNc({ open: false, name: '' }); };
  const catName = (id: string) => cats.find((c) => c.id === id)?.name ?? '';

  const save = () => {
    const name = draft.name.trim(); const cents = toCents(draft.price);
    if (!name) { setError('Give the service a name.'); return; }
    if (cents <= 0) { setError('Enter a price above zero, like 45 or 45.50.'); return; }
    if (!draft.addon && !draft.catId) { setError('Choose a category.'); return; }
    if (!(draft.dur > 0)) { setError('Enter how many minutes it takes.'); return; }
    const bad = draft.wait ? gapProblem(draft.dur, draft.gapAfter, draft.gap) : ''; if (bad) { setError('Check the processing time. ' + bad); return; }
    if (draft.addon && !draft.parents.length) { setError('Choose at least one service this add-on goes with.'); return; }
    if (!draft.addon && !draft.staff.length && team.length !== 1) { setError('Choose who does this service, so clients can book it.'); return; }
    startT(async () => {
      const r = await saveService({ id: mode === 'edit' ? selectedId ?? undefined : undefined, name, categoryId: draft.catId, dur: draft.dur, gapAfter: draft.wait ? draft.gapAfter : 0, gap: draft.wait ? draft.gap : 0, price: draft.price, desc: draft.desc, online: draft.online, staffIds: draft.staff.length || team.length !== 1 ? draft.staff : [team[0].id], addon: draft.addon, parentIds: draft.parents });
      if (r.error) { setError(r.error); return; }
      setError(''); setConfirm(false); setFilter('all');
      if (r.created) { setSelectedId(r.id!); setMode('edit'); setNotice('Service added'); } else setNotice('Service saved');
      setDraft((d) => ({ ...d, name, price: String(cents / 100) }));
      setOpen(false);
      router.refresh();
    });
  };
  const remove = () => {
    if (!selectedId) return;
    const id = selectedId;
    startT(async () => {
      const r = await deleteService(id);
      if (r.error) { setError(r.error); setConfirm(false); return; }
      setConfirm(false); setError('');
      setSelectedId(null); setOpen(false); setNotice('');
      router.refresh();
    });
  };
  const createCat = () => {
    const name = nc.name.trim(); if (!name) { setError('Enter a category name.'); return; }
    startT(async () => {
      const r = await addCategory(name);
      if (r.error) { setError(r.error); return; }
      setExtraCats((e) => [...e, { id: r.id!, name: r.name! }]); set('catId', r.id!); setNc({ open: false, name: '' }); router.refresh();
    });
  };

  const renameCat = () => {
    if (!draft.catId) return;
    startT(async () => {
      const r = await renameCategory(draft.catId, ce.name);
      if (r.error) { setError(r.error); return; }
      setError(''); setCe({ mode: '', name: '' }); setNotice('Category renamed'); router.refresh();
    });
  };
  const removeCat = () => {
    if (!draft.catId) return;
    const id = draft.catId;
    startT(async () => {
      const r = await deleteCategory(id);
      if (r.error) { setError(r.error); setCe({ mode: '', name: '' }); return; }
      setExtraCats((e) => e.filter((x) => x.id !== id)); setError(''); setCe({ mode: '', name: '' });
      setDraft((d) => ({ ...d, catId: props.cats.find((x) => x.id !== id)?.id ?? '' })); setNotice('Category removed'); router.refresh();
    });
  };

  const sq = query.trim().toLowerCase();
  const rows = services.filter((s) => (filter === 'all' || s.catId === filter) && (!sq || (s.name + ' ' + s.cat + ' ' + s.desc).toLowerCase().includes(sq)));
  const durs = DURS;
  const mains = services.filter((s) => !s.addon);
  return { busy, cats, services, mains, team, narrow, canEdit: props.canEdit, selectedId, mode, draft, set, filter, setFilter, query, setQuery, confirm, setConfirm, error, notice, open, setOpen, nc, setNc, ce, setCe, renameCat, removeCat,
    select, startNew, save, remove, createCat, rows, durs, catName, setError };
}
type C = ReturnType<typeof useServices>;
export type ServicesCtl = C;

const tile = (cIdx: number, cat: string) => { const t = categoryTone(cat, cIdx); return 'flex:0 0 40px;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;background:' + t.bg + ';color:' + t.fg; };
const rowLabel = (s: SvcRow) => s.name + (s.addon ? ' (add-on)' : '') + ', ' + s.dur + ' minutes, ' + dollars(s.priceCents) + ', ' + (s.online ? 'bookable online' : 'hidden online');


const COLS: Col<SvcRow>[] = [
  { id: 'name', label: 'Service', flex: 3, min: 130, sort: 'text', value: (s) => s.name, cell: (s) => <Lead pic={<span style={S(tile(s.catIdx, s.cat))}>{initialsOf(s.name, { fallback: 'S' })}</span>} name={s.name} sub={s.desc} after={s.addon && <span style={S('margin-left:8px')}><Chip size="xs" tone="purple">Add-on</Chip></span>} /> },
  { id: 'cat', label: 'Category', flex: 1, min: 64, clip: true, sort: 'text', value: (s) => s.cat, cell: (s) => s.cat },
  { id: 'dur', label: 'Duration', flex: 0.9, min: 62, sort: 'number', value: (s) => s.dur, cell: (s) => duration(s.dur) },
  { id: 'price', label: 'Price', flex: 0.8, min: 56, sort: 'number', value: (s) => s.priceCents, cell: (s) => dollars(s.priceCents), css: 'font-weight:500' },
  { id: 'online', label: 'Online', flex: 1, min: 72, sort: 'rank', value: (s) => (s.online ? 0 : 1), cell: (s) => <Chip tone={s.online ? 'green' : 'grey'}>{s.online ? 'Online' : 'Hidden'}</Chip> },
];

function Desktop({ c }: { c: C }) {
  const { services, rows, cats, mode, selectedId, filter, setFilter, notice } = c;
  const online = services.filter((s) => s.online).length;
  const sorted = useSorted(rows, COLS);
  const catCount = cats.filter((x) => services.some((s) => s.catId === x.id)).length;
  const chips = [{ id: 'all', label: 'All services' }, ...cats.map((x) => ({ id: x.id, label: x.name }))];
  return (
    <div className="only-d d-cal cal-root desk-frame" style={S(DESK_FRAME)}>
      <PageHeader title="Services" subtitle={`${plural(services.length, 'service')}, ${online} bookable online`} query={c.query} onQuery={c.setQuery} placeholder="Search services" actionLabel="New service" onAction={c.startNew} showAction={c.canEdit} />

      <section aria-label="Services at a glance" style={S('display:flex;flex-wrap:wrap;gap:20px 64px')}>
        {([['Services', services.length], ['Categories', catCount], ['Bookable online', online]] as const).map(([l, v]) => (
          <Stat key={l} label={l} value={String(v)} />
        ))}
      </section>

      {!!notice && <Notice>{notice}</Notice>}

      <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:20px')}>
        <section aria-label="Service list" style={S(DESK_LIST)}>
          <div style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid #E6E8EC')}>
            <div role="group" aria-label="Filter services" style={S('display:flex;flex-wrap:wrap;gap:8px')}>
              {chips.map((x) => <FilterChip key={x.id} on={filter === x.id} onClick={() => setFilter(x.id)}>{x.label}</FilterChip>)}
            </div>
            <span style={S('color:#5E6673;font-size:13px')}>{'Showing ' + rows.length + ' of ' + services.length}</span>
          </div>
          <DeskTable cols={COLS} sorted={sorted} onPick={c.select} isOn={(s) => c.open && mode === 'edit' && selectedId === s.id} label={rowLabel} />
          {rows.length === 0 && (services.length === 0 ? <Empty inList icon="services" title="No services yet" body={c.canEdit ? 'Add a category, then your first service, so clients can book.' : 'The owner adds services here.'} action={c.canEdit ? 'New service' : undefined} onAction={c.startNew} /> : <Note inList>{'Nothing matches "' + c.query.trim() + '".'}</Note>)}
        </section>

      </div>
      {c.open && <Mobile c={c} drawer />}
    </div>
  );
}

function Mobile({ c, drawer }: { c: C; drawer?: boolean }) {
  const { services, rows, cats, open, filter, setFilter, mode } = c;
  const [fopen, setFopen] = useState(false);
  const online = services.filter((s) => s.online).length;
  const chips = [{ id: 'all', label: 'All services' }, ...cats.map((x) => ({ id: x.id, label: x.name }))];
  return (
    <div className={rootCls(drawer)} style={S(PHONE_FRAME)}>
      <MobileHeader title="Services" subtitle={`${plural(services.length, 'service')}, ${online} bookable online`} query={c.query} onQuery={c.setQuery} placeholder="Search services" />

      <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:0 20px 20px;display:flex;flex-direction:column;gap:20px')}>
        <section aria-label="Services at a glance" style={S('display:flex;gap:12px')}>
          <StatCard label="Services" value={String(services.length)} />
          <StatCard label="Bookable online" value={String(online)} />
        </section>

        {!!c.notice && !open && <Notice>{c.notice}</Notice>}
        <div style={S('display:flex;gap:10px')}>
          <FilterButton onClick={() => setFopen(true)} active={filter !== 'all'} label="Filter services" />
          {c.canEdit && (
            <button onClick={c.startNew} style={S(BLACK + ';gap:8px')}>
              <Icon name="plus" color="#FFFFFF" />
              New service
            </button>
          )}
        </div>
        {filter !== 'all' && <ActiveFilter label={chips.find((x) => x.id === filter)?.label ?? ''} onClear={() => setFilter('all')} />}

        <ul style={S(ROW_LIST)}>
          {rows.map((s) => (
            <li key={s.id}>
              <button onClick={() => c.select(s.id)} aria-label={rowLabel(s)} style={S('display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:68px;padding:10px 16px;border:0;border-bottom:1px solid #EEF0F3;background:transparent;text-align:left;font:inherit;color:#0E1116;cursor:pointer')}>
                <span style={S(tile(s.catIdx, s.cat))}>{initialsOf(s.name, { fallback: 'S' })}</span>
                <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{s.name}{s.addon && <span style={S('margin-left:8px')}><Chip size="xs" tone="purple">Add-on</Chip></span>}</span><span style={S('display:block;font-size:13px;color:#5E6673;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{duration(s.dur) + ', ' + s.cat}</span></span>
                <span style={S('flex:0 0 auto;text-align:right')}><span style={S('display:block;font-size:15px;font-weight:600')}>{dollars(s.priceCents)}</span><span style={S('display:block;margin-top:2px')}><Chip tone={s.online ? 'green' : 'grey'}>{s.online ? 'Online' : 'Hidden'}</Chip></span></span>
              </button>
            </li>
          ))}
        </ul>
        {rows.length === 0 && (services.length === 0 ? <Empty icon="services" title="No services yet" body={c.canEdit ? 'Add a category, then your first service, so clients can book.' : 'The owner adds services here.'} action={c.canEdit ? 'New service' : undefined} onAction={c.startNew} /> : <p style={S('margin:0;text-align:center;color:#5E6673;font-size:14px')}>{'Nothing matches "' + c.query.trim() + '".'}</p>)}
      </main>

      <MobileTabs active="more" />
      {fopen && <FilterSheet title="Filter services" options={chips} value={filter} onPick={setFilter} onClose={() => setFopen(false)} />}

      {open && (
        <BottomSheet label="Service editor" onClose={() => c.setOpen(false)} backdropLabel="Close editor" gap={18} handle={false}>
            <ServiceFlow key={mode + (c.selectedId ?? 'new')} c={c} />
          </BottomSheet>
      )}
    </div>
  );
}

export function ServicesView(props: Props) {
  const c = useServices(props);
  useNewParam(() => c.startNew());
  return (<>
    {c.narrow !== false && <Mobile c={c} />}
    {c.narrow !== true && <Desktop c={c} />}
  </>);
}
