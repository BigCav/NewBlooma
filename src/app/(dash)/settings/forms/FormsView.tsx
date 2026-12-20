'use client';
// Forms and consultations: what clients fill in before an appointment, which services need which form, how long it stays valid and what happens when one is missing.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { MobileHeader, MobileTabs, PageHeader } from '@/components/Chrome';
import { BACK, BLACK, BLACK_MD, CHEV, Icon, KV_ROW, Note, FieldError, Notice, OUTLINE, OUTLINE_MD, OUTLINE_SM, RING, dim, DESK_FRAME, PHONE_FRAME } from '@/components/ui';
import { plural } from '@/lib/display';
import { TONE } from '@/lib/tones';
import { S } from '../../calendar/pickers';
import { HOW_OPTS, QTYPES, STARTERS, VALID_OPTS, type How, type Miss, type QType, type Tpl } from '@/lib/forms-shared';
import { addStarter, deleteForm, saveForm } from './actions';
import { FormPage } from './FormPage';

type DQ = { id: string; label: string; type: QType; required: boolean; options: string; detail: string };
type Draft = { id: string; isNew: boolean; name: string; catIds: string[]; validMonths: number; how: How; miss: Miss; consentText: string; askPhotos: boolean; isPatch: boolean; qs: DQ[] };
type Props = { templates: Tpl[]; cats: { id: string; name: string }[]; initial?: string };

const draftOf = (t: Tpl): Draft => ({ id: t.id, isNew: false, name: t.name, catIds: t.catIds.slice(), validMonths: t.validMonths, how: t.how, miss: t.miss, consentText: t.consentText ?? '', askPhotos: t.askPhotos, isPatch: t.isPatch,
  qs: t.questions.map((q) => ({ id: q.id, label: q.label, type: q.type, required: q.required, options: q.options.join(', '), detail: q.detailPrompt ?? '' })) });
let UID = 0;

function useForms(props: Props) {
  const router = useRouter();
  const [busy, startT] = useTransition();
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => { const mq = window.matchMedia('(max-width:767px)'); const f = () => setNarrow(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  const [forms, setForms] = useState<Draft[]>(() => props.templates.map(draftOf));
  const [sel, setSel] = useState<string>(() => props.templates.find((t) => t.id === props.initial)?.id ?? props.templates[0]?.id ?? '');
  const dirty = useRef<Set<string>>(new Set());
  const [, bump] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [nq, setNq] = useState<{ label: string; type: QType }>({ label: '', type: 'short' });
  const [confirmDel, setConfirmDel] = useState(false);
  const [open, setOpen] = useState(false);
  // New data from the server replaces every form except ones with unsaved edits.
  useEffect(() => { setForms((prev) => { const keepNew = prev.filter((d) => d.isNew); const next = props.templates.map((t) => (dirty.current.has(t.id) ? prev.find((d) => d.id === t.id) ?? draftOf(t) : draftOf(t))); return [...next, ...keepNew]; }); }, [props.templates]);
  const cur = forms.find((d) => d.id === sel) ?? forms[0] ?? null;
  const isDirty = !!cur && (cur.isNew || dirty.current.has(cur.id));

  const patch = (fn: (d: Draft) => void) => { if (!cur) return; setForms((all) => all.map((d) => { if (d.id !== cur.id) return d; const n: Draft = { ...d, catIds: d.catIds.slice(), qs: d.qs.map((q) => ({ ...q })) }; fn(n); return n; })); dirty.current.add(cur.id); bump((x) => x + 1); setNotice(''); setError(''); };
  const pick = (id: string) => { setSel(id); setError(''); setNotice(''); setConfirmDel(false); setOpen(true); };
  const addForm = () => { const id = 'new-' + (++UID); setForms((all) => [...all, { id, isNew: true, name: 'Untitled form', catIds: [], validMonths: 12, how: 'client', miss: 'warn', consentText: '', askPhotos: false, isPatch: false, qs: [] }]); setSel(id); setError(''); setNotice(''); setConfirmDel(false); setOpen(true); };
  const save = () => {
    if (!cur) return;
    const d = cur;
    startT(async () => {
      const r = await saveForm({ id: d.isNew ? null : d.id, name: d.name, catIds: d.catIds, validMonths: d.validMonths, how: d.how, miss: d.miss, consentText: d.consentText, askPhotos: d.askPhotos, isPatch: d.isPatch,
        questions: d.qs.map((q) => ({ id: q.id, label: q.label, type: q.type, required: q.required, options: q.options.split(/[,\n]/).map((o) => o.trim()).filter(Boolean), detailPrompt: q.detail })) });
      if (r.error) { setError(r.error); setNotice(''); return; }
      dirty.current.delete(d.id);
      if (d.isNew) { setForms((all) => all.filter((x) => x.id !== d.id)); setSel(r.id!); }
      setError(''); setNotice(r.notice ?? 'Form saved'); router.refresh();
    });
  };
  const remove = () => { if (!cur) return; const d = cur; if (d.isNew) { setForms((all) => all.filter((x) => x.id !== d.id)); setSel(forms.find((x) => x.id !== d.id)?.id ?? ''); setOpen(false); return; } startT(async () => { const r = await deleteForm(d.id); if (r.error) { setError(r.error); return; } dirty.current.delete(d.id); setConfirmDel(false); setSel(''); setOpen(false); setNotice(r.notice ?? ''); router.refresh(); }); };
  const starter = (key: string) => startT(async () => { const r = await addStarter(key); if (r.error) { setError(r.error); return; } setSel(r.id!); setOpen(true); setError(''); setNotice('Form added. Check the details, then save any changes.'); router.refresh(); });
  const addQ = () => { const t = nq.label.trim(); if (!t) { setError('Type the question first.'); return; } patch((d) => { d.qs.push({ id: 'q' + (++UID), label: t, type: nq.type, required: false, options: nq.type === 'one' || nq.type === 'many' ? 'Option one, Option two' : '', detail: '' }); }); setNq({ label: '', type: nq.type }); };
  const unused = STARTERS.filter((s) => !forms.some((f) => f.name.trim().toLowerCase() === s.name.toLowerCase()));
  return { ...props, busy, narrow, forms, cur, sel, pick, addForm, patch, save, remove, starter, unused, error, setError, notice, nq, setNq, addQ, isDirty, confirmDel, setConfirmDel, open, setOpen };
}
type C = ReturnType<typeof useForms>;
export type FormsCtl = C;



/** Phone: a list of forms like Settings, and each one opens as a full-page sheet. */
const FORM_ICON = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3A2BB5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M9 9h6M9 13h6M9 17h3" /></svg>;
const TILE = `flex:0 0 44px;width:44px;height:44px;border-radius:16px;background:${TONE.purple.bg};display:flex;align-items:center;justify-content:center`;

/** Phone: a card per form, then ready-made ones. A form opens as its own page. */
function MobileList({ c }: { c: C }) {
  const sub = (d: C['forms'][number]) => (d.catIds.length ? c.cats.filter((x) => d.catIds.includes(x.id)).map((x) => x.name).join(', ') : 'Not needed for any service yet') + ' · ' + plural(d.qs.length, 'question');
  return (<>
    <button onClick={c.addForm} style={S(BLACK + ';flex:0 0 auto')}>New form</button>
    {!!c.error && !c.open && <FieldError>{c.error}</FieldError>}
    {!!c.notice && !c.open && <Notice>{c.notice}</Notice>}
    {c.forms.map((d) => (
      <button key={d.id} onClick={() => c.pick(d.id)} aria-label={(d.name || 'Untitled form') + ', ' + sub(d)} style={S('display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;padding:16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF;text-align:left;font:inherit;color:#0E1116;cursor:pointer')}>
        <span style={S(TILE)}>{FORM_ICON}</span>
        <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:16px;font-weight:600;letter-spacing:-0.01em;overflow-wrap:anywhere')}>{d.name || 'Untitled form'}</span><span style={S('display:block;margin-top:2px;font-size:13px;color:#5E6673;overflow-wrap:anywhere')}>{sub(d)}</span></span>{CHEV}
      </button>
    ))}
    {c.forms.length === 0 && <section style={S('box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:6px')}><h2 style={S('margin:0;font-size:16px;font-weight:600')}>No forms yet</h2><Note>Forms are what clients fill in before a visit. Add a ready-made one below, or make your own.</Note></section>}
    {c.unused.length > 0 && (
      <section aria-label="Ready-made forms" style={S('display:flex;flex-direction:column;gap:10px')}>
        <h2 style={S('margin:6px 0 0;font-size:16px;font-weight:600;letter-spacing:-0.01em')}>Ready-made forms</h2>
        {c.unused.map((s) => (
          <div key={s.key} style={S('display:flex;align-items:center;gap:14px;box-sizing:border-box;padding:14px 16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
            <span style={S(TILE)}>{FORM_ICON}</span>
            <span style={S('flex:1 1 auto;min-width:0;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{s.name}</span>
            <button onClick={() => c.starter(s.key)} disabled={c.busy} className="ghost" aria-label={'Add ' + s.name} style={S('flex:0 0 auto;height:40px;padding:0 18px;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF;color:#0E1116;font:inherit;font-size:14px;font-weight:500;cursor:pointer' + dim(c.busy))}>Add</button>
          </div>
        ))}
      </section>
    )}
  </>);
}

/** Forms on a computer, laid out like the client's account page: your forms and the ready-made ones as cards side by side, and a card
 *  beside them on how forms reach clients. */
function DeskList({ c, back }: { c: C; back: React.ReactNode }) {
  const sub = (d: C['forms'][number]) => (d.catIds.length ? c.cats.filter((x) => d.catIds.includes(x.id)).map((x) => x.name).join(', ') : 'Not needed for any service yet') + ' · ' + plural(d.qs.length, 'question');
  const grid = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px';
  const card = 'display:flex;align-items:center;gap:14px;width:100%;height:100%;box-sizing:border-box;padding:16px 18px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF;text-align:left;font:inherit;color:#0E1116';
  const linked = c.forms.filter((d) => d.catIds.length > 0).length;
  return (
    <div style={S('width:100%;max-width:1100px;margin:0 auto;display:flex;flex-direction:column;gap:28px')}>
      <header style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px')}>
        <div style={S('display:flex;align-items:center;gap:14px;min-width:0')}>
          {back}
          <div style={S('min-width:0')}>
            <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>Forms</h1>
            <p style={S('margin:4px 0 0;font-size:15px;color:#5E6673')}>What clients fill in before an appointment</p>
          </div>
        </div>
        <button onClick={c.addForm} style={S(BLACK_MD + ';padding:0 22px;gap:8px')}><Icon name="plus" color="#FFFFFF" />New form</button>
      </header>
      {!!c.error && !c.open && <FieldError>{c.error}</FieldError>}
      {!!c.notice && !c.open && <Notice>{c.notice}</Notice>}
      <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
        <div style={S('flex:999 1 480px;min-width:0;display:flex;flex-direction:column;gap:28px')}>
          <section aria-label="Your forms" style={S('display:flex;flex-direction:column;gap:12px')}>
            <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your forms</h2>
            {c.forms.length === 0 ? <div style={S('box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:20px')}><Note>No forms yet. Add a ready-made one below, or start your own with New form.</Note></div> : (
              <div style={S(grid)}>
                {c.forms.map((d) => (
                  <button key={d.id} onClick={() => c.pick(d.id)} className="s-card" aria-label={(d.name || 'Untitled form') + ', ' + sub(d)} style={S(card + ';cursor:pointer')}>
                    <span style={S(TILE)}>{FORM_ICON}</span>
                    <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:16px;font-weight:600;letter-spacing:-0.01em;overflow-wrap:anywhere')}>{d.name || 'Untitled form'}</span><span style={S('display:block;margin-top:2px;font-size:13px;color:#5E6673;overflow-wrap:anywhere')}>{sub(d)}</span></span>{CHEV}
                  </button>
                ))}
              </div>
            )}
          </section>
          {c.unused.length > 0 && (
            <section aria-label="Ready-made forms" style={S('display:flex;flex-direction:column;gap:12px')}>
              <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Ready-made forms</h2>
              <div style={S(grid)}>
                {c.unused.map((x) => (
                  <div key={x.key} style={S(card)}>
                    <span style={S(TILE)}>{FORM_ICON}</span>
                    <span style={S('flex:1 1 auto;min-width:0;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{x.name}</span>
                    <button onClick={() => c.starter(x.key)} disabled={c.busy} className="ghost" aria-label={'Add ' + x.name} style={S(OUTLINE_SM + ';flex:0 0 auto' + dim(c.busy))}>Add</button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <aside aria-label="How forms work" style={S('flex:1 1 300px;max-width:360px;min-width:0;position:sticky;top:24px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:16px')}>
          <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>How forms work</h2>
          <p style={S('margin:0;font-size:14px;line-height:1.5;color:#5E6673')}>Link a form to the services that need it, and clients who book them are asked to fill it in before their visit. Their answers show on the client's profile, under Records.</p>
          <dl style={S('margin:0;display:flex;flex-direction:column')}>
            <div style={S(KV_ROW)}><dt style={S('color:#5E6673')}>Your forms</dt><dd style={S('margin:0;font-weight:500')}>{c.forms.length}</dd></div>
            <div style={S(KV_ROW)}><dt style={S('color:#5E6673')}>Linked to services</dt><dd style={S('margin:0;font-weight:500')}>{linked}</dd></div>
          </dl>
          <Link href="/clients/forms" className="ghost" style={S(OUTLINE_MD + ';width:100%')}>See client forms</Link>
        </aside>
      </div>
    </div>
  );
}

export function FormsView(props: Props) {
  const c = useForms(props);
  const back = <Link href="/settings" aria-label="Back to settings" style={S(RING)}>{BACK}</Link>;
  return (<>
    {c.narrow !== false && (
      <div className="only-m m-cal cal-root" style={S(PHONE_FRAME)}>
        <MobileHeader title="Forms" subtitle="What clients fill in before an appointment" showSearch={false} />
        <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:0 20px 20px;display:flex;flex-direction:column;gap:14px')}><MobileList c={c} /></main>
        <MobileTabs active="more" />
        {c.open && c.cur && <FormPage key={c.cur.id} c={c} />}
      </div>
    )}
    {c.narrow !== true && (
      <div className="only-d d-cal cal-root desk-frame" style={S(DESK_FRAME)}>
        <DeskList c={c} back={back} />
        {c.open && c.cur && <div className="m-cal cal-root m-drawer"><FormPage key={c.cur.id} c={c} /></div>}
      </div>
    )}
  </>);
}
