'use client';
import { Tabs } from '@/components/Tabs';
// The client's profile, on a phone and on a computer. The computer shows the same pages in a drawer on the right.
import { AnswerBox, Avatar, BACK, BAR, BLACK, CHEV, CLOSE, Chip, DOTS, FIELD_IN, Field, FieldError, FilterChip, Icon, MENU_ROW, Note, Notice, OUTLINE, PAGE, RING, ScreenHeader, SwitchRow, TILE, dim, BLACK_MD, OUTLINE_MD, DESK_FRAME, KV_ROW } from '@/components/ui';
import { BottomSheet } from '@/components/BottomSheet';
import { ConfirmBox } from '@/components/ConfirmBox';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { MobileTabs } from '@/components/Chrome';
import { S } from '../../calendar/pickers';
import { ChatPage, ChatPanel } from '@/components/ChatPanel';
import { QaGroup, QA_ITEM, QuickActions } from '../../calendar/VisitSheet';
import { addNote, deleteClient, recordPatchTest, removeNote, saveFormula, sendClientMessage, setAllergies, setPatchTest, setPreference, updateClient } from '../actions';
import { phoneInput } from '@/lib/phone';
import { PATCH_TONE, TAG_TONE, patchInfo, type Channels, type ClientRow } from '../shared';
import { niceDate } from '@/lib/forms-shared';
import { dollars } from '@/lib/format';
import { plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { MONTHS_FULL } from '@/lib/cal';
import { birthdayParts } from '@/lib/marketing-shared';
import { PAYMENT_STATUS, bookingStatus } from '@/lib/status';
import { TONE } from '@/lib/tones';

/** "14 March" from a stored birthday (the year is never shown or used). */
const birthdayText = (b: string) => { const p = birthdayParts(b); return p ? `${p.day} ${MONTHS_FULL[p.month - 1]}` : 'Not added'; };

export type ProfileData = {
  row: ClientRow; since: string; allergies: string[]; patchOn: string | null; formula: string; reminders: boolean; marketing: boolean; birthday: string;
  notes: { id: string; text: string }[];
  forms: { id: string; name: string; date: string; flagged: boolean; answers: { k: string; v: string }[] }[];
  today: string; channels: Channels;
  messages: { id: string; mine: boolean; text: string; day: string; time: string }[];
  appts: { id: string; href: string; month: string; label: string; time: string; status: string; staff: string; services: string; cents: number; pay: string; upcoming: boolean }[];
};

function useProfile(d: ProfileData) {
  const router = useRouter();
  const [busy, startT] = useTransition();
  const { row } = d;
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:767px)');
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const [notes, setNotes] = useState(d.notes);
  const [allergies, setAl] = useState(d.allergies);
  const [patchOn, setPatchOn] = useState(d.patchOn);
  const [formula, setFormula] = useState(d.formula);
  const [saved, setSaved] = useState(d.formula);
  const [reminders, setReminders] = useState(d.reminders);
  const [marketing, setMarketing] = useState(d.marketing);
  const [noteDraft, setNoteDraft] = useState('');
  const [allergyDraft, setAllergyDraft] = useState('');
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [ed, setEd] = useState({ name: '', email: '', phone: '', bm: '', bd: '' });
  const [confirmDel, setConfirmDel] = useState(false);
  const [ask, setAsk] = useState<{ kind: 'note' | 'allergy'; key: string; label: string } | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const first = firstName(row.name);
  const fail = (e?: string) => { setError(e ?? 'Something went wrong. Please try again.'); };
  const run = (fn: () => Promise<{ error?: string }>, ok: () => void) => startT(async () => { const r = await fn(); if (r.error) { fail(r.error); return; } setError(''); ok(); });

  return {
    d, row, first, narrow, busy, notes, allergies, patchOn, formula, setFormula, saved, reminders, marketing, noteDraft, setNoteDraft, allergyDraft, setAllergyDraft, mode, setMode, notice, setNotice, error, setError,
    addNote: () => { const t = noteDraft.trim(); if (!t) return; startT(async () => { const r = await addNote(row.id, t); if (r.error) { fail(r.error); return; } setError(''); setNotes((n) => [...n, { id: r.id!, text: t }]); setNoteDraft(''); setNotice('Note added'); }); },
    removeNote: (id: string) => run(() => removeNote(id), () => { setNotes((n) => n.filter((x) => x.id !== id)); }),
    addAllergy: () => { const t = allergyDraft.trim(); if (!t) return; const next = allergies.includes(t) ? allergies : [...allergies, t]; run(() => setAllergies(row.id, next), () => { setAl(next); setAllergyDraft(''); setNotice('Alert added'); }); },
    removeAllergy: (i: number) => { const next = allergies.filter((_, j) => j !== i); run(() => setAllergies(row.id, next), () => setAl(next)); },
    recordPatch: () => startT(async () => { const r = await recordPatchTest(row.id); if (r.error) { fail(r.error); return; } setPatchOn(r.on!); setNotice('Patch test recorded for today'); }),
    setPatch: (on: string | null) => run(() => setPatchTest(row.id, on), () => { setPatchOn(on); }),
    saveFormula: () => run(() => saveFormula(row.id, formula), () => { setSaved(formula); setNotice('Formula saved'); }),
    toggle: (k: 'reminders' | 'marketing') => { const v = k === 'reminders' ? !reminders : !marketing; run(() => setPreference(row.id, k, v), () => (k === 'reminders' ? setReminders(v) : setMarketing(v))); },
    ed, setEd, confirmDel, setConfirmDel, ask, setAsk,
    startEdit: () => { const b = birthdayParts(d.birthday); setEd({ name: row.name, email: row.email, phone: row.phone, bm: b ? String(b.month) : '', bd: b ? String(b.day) : '' }); setConfirmDel(false); setMode('edit'); setError(''); setNotice(''); },
    saveEdit: () => { if (!ed.name.trim()) { setError("Add the client's name."); return; } if (!!ed.bm !== !!ed.bd) { setError('Choose both the day and the month of the birthday, or neither.'); return; } run(() => updateClient(row.id, ed.name, ed.email, ed.phone, ed.bm && ed.bd ? { month: Number(ed.bm), day: Number(ed.bd) } : null), () => { setMode('view'); setNotice('Details saved'); router.refresh(); }); },
    removeClient: () => run(() => deleteClient(row.id), () => { router.push('/clients'); router.refresh(); }),
  };
}
type C = ReturnType<typeof useProfile>;

const CARD_M = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:14px';
const LIST_CARD = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:8px 20px';
const TXTIN = (h: number) => ({ ...S('box-sizing:border-box;width:100%;height:' + h + 'px;padding:0 14px;border:1px solid #E6E8EC;border-radius:16px;font:inherit;font-size:15px;color:#0E1116;background:#FFFFFF;flex:1 1 auto;min-width:0'), minHeight: 0 });
const X = <Icon name="close" size={14} color="#5E6673" w={2.2} />;
const PHONE_P = 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z';
const MAIL_P = 'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm0 1 8 6 8-6';
const CAL_P = 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18V7A1.5 1.5 0 0 1 5 5.5zM3.5 10h17M8 3.5v4M16 3.5v4';
const ico = (path: string) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5E6673" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={S('flex:0 0 auto')} aria-hidden="true"><path d={path} /></svg>;
const MAIL_ICON = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0E1116" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="3" /><path d="m4.5 7.5 7.5 5.5 7.5-5.5" /></svg>;

/** Asks before a note or an allergy is taken off the client. */
function AskRemove({ c }: { c: C }) {
  const a = c.ask;
  if (!a) return null;
  return <ConfirmBox label="Confirm removal" title={a.kind === 'note' ? 'Remove this note?' : 'Remove ' + a.label + ' from the allergies?'} body={a.kind === 'note' ? a.label : undefined} action="Remove" busy={c.busy}
    onAction={() => { c.setAsk(null); if (a.kind === 'note') c.removeNote(a.key); else c.removeAllergy(Number(a.key)); }} onKeep={() => c.setAsk(null)} />;
}

/** A text box with an Add button beside it (notes, allergies). */
function AddRow({ id, value, onChange, onAdd, placeholder, busy }: { id: string; value: string; onChange: (v: string) => void; onAdd: () => void; placeholder: string; busy: boolean }) {
  return (
    <div style={S('display:flex;gap:8px')}><label htmlFor={id} style={S('position:absolute;left:-9999px')}>{placeholder}</label>
      <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onAdd(); }} placeholder={placeholder} style={TXTIN(48)} />
      <button onClick={onAdd} disabled={busy} style={S(OUTLINE_MD + ';flex:0 0 auto' + dim(busy))}>{busy ? 'Adding…' : 'Add'}</button></div>
  );
}

/** The number beside a menu row (how many notes, forms ...). */
const Count = ({ n }: { n: number }) => <span style={S('flex:0 0 auto;min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:999px;font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:center;background:' + TONE.grey.bg + ';color:' + TONE.grey.fg)}>{n}</span>;

type Sub = 'home' | 'overview' | 'appointments' | 'messages' | 'details' | 'notes' | 'alerts' | 'formula' | 'forms' | 'prefs';
const SUB_TITLE: Record<Sub, string> = { home: '', overview: 'Overview', appointments: 'Appointments', messages: 'Messages', details: 'Client details', notes: 'Notes', alerts: 'Allergies and patch tests', formula: 'Colour formula', forms: 'Client forms', prefs: 'Preferences' };

/** What a visit in the appointments list is called and coloured: the booking status table, plus Refunded for a refunded sale. */
const visitStatus = (s: string) => (s === 'refunded' ? PAYMENT_STATUS.refunded : bookingStatus(s));
/** Visits that did not happen (or were paid back) sit in a faded red card with the text struck through. */
const STRUCK = ['cancelled', 'no_show', 'refunded'];
const CARD_PLAIN = 'background:#FFFFFF;border:1px solid #E6E8EC;color:#0E1116';
const CARD_STRUCK = 'background:color-mix(in srgb, ' + TONE.red.bg + ' 45%, #FFFFFF);border:1px solid ' + TONE.red.bg + ';color:' + TONE.red.fg;

/** The profile's tabs, like a team member's profile on the salon page. Records gathers notes, allergies, the colour formula and forms. */
type Tab = 'overview' | 'appointments' | 'records' | 'details';
const TABS = [['overview', 'Overview'], ['appointments', 'Visits'], ['records', 'Records'], ['details', 'Details']] as const;
/** Which tab a page lives on, for the links between them (the Allergies row on Overview opens Records). */
const tabOf = (v: Sub): Tab => (v === 'appointments' ? 'appointments' : v === 'details' || v === 'prefs' ? 'details' : v === 'notes' || v === 'alerts' || v === 'formula' || v === 'forms' ? 'records' : 'overview');
const H2P = 'margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em';

/** Who it is, on the grey page like a team member's profile: the photo, the name, and their tag and contact line. */
function ProfileTop({ c, m }: { c: C; m: boolean }) {
  const { row } = c;
  return (
    <section aria-label="Client" style={S('display:flex;align-items:center;gap:16px;min-width:0;flex:1 1 auto')}>
      <Avatar name={row.name} size="xxl" />
      <div style={S('min-width:0')}>
        <h1 style={S('margin:0;font-size:' + (m ? 22 : 30) + 'px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;overflow-wrap:anywhere')}>{row.name}</h1>
        <div style={S('margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:14px;color:#5E6673')}><Chip tone={TAG_TONE[row.tag]}>{row.tag}</Chip><span style={S('overflow-wrap:anywhere')}>{row.phone || row.email || c.d.since}</span></div>
      </div>
    </section>
  );
}

/** The round More and Messages buttons and Book appointment, the same on a phone and a computer. */
function ProfileActions({ c, onMessages, onMore, m }: { c: C; onMessages: () => void; onMore: () => void; m: boolean }) {
  const ring = RING + ';flex:0 0 ' + (m ? 52 : 48) + 'px;width:' + (m ? 52 : 48) + 'px;height:' + (m ? 52 : 48) + 'px';
  return (
    <div style={S('display:flex;gap:10px;flex:' + (m ? '1 1 auto' : '0 0 auto'))}>
      <button className="ghost" onClick={onMore} aria-label="More actions" aria-haspopup="dialog" style={S(ring)}>{DOTS}</button>
      <button className="ghost" onClick={onMessages} aria-label={'Messages with ' + c.first} style={S(ring)}>{MAIL_ICON}</button>
      <Link href={`/calendar?new=1&cid=${encodeURIComponent(c.row.id)}`} style={S((m ? BLACK : BLACK_MD + ';padding:0 22px'))}>Book appointment</Link>
    </div>
  );
}

/** What one tab shows. Records stacks its four parts, each under its own heading; an open form takes the whole tab. */
function TabBody({ c, tab, setTab, apFilter, setApFilter, openForm, setOpenForm, wide }: {
  c: C; tab: Tab; setTab: (t: Tab) => void; apFilter: 'all' | 'upcoming' | 'past'; setApFilter: (f: 'all' | 'upcoming' | 'past') => void;
  openForm: string; setOpenForm: (id: string) => void; wide: boolean;
}) {
  const go = (v: Sub) => { setOpenForm(''); setTab(tabOf(v)); };
  const page = (v: Sub, cc: C = c) => <ProfilePages c={cc} view={v} setView={go} apFilter={apFilter} setApFilter={setApFilter} openForm={openForm} setOpenForm={setOpenForm} money={!wide} />;
  // The message under the tabs shows once, not again under every part of Records.
  const hush = { ...c, notice: '' };
  if (tab === 'records' && openForm) return page('forms');
  if (tab === 'records') return (<>
    {!!c.notice && <Notice>{c.notice}</Notice>}
    {(['alerts', 'notes', 'formula', 'forms'] as const).map((v) => <div key={v} style={S('display:flex;flex-direction:column;gap:12px')}><h2 style={S(H2P)}>{SUB_TITLE[v]}</h2>{page(v, hush)}</div>)}
  </>);
  if (tab === 'details') return (<>
    {page('details')}
    <div style={S('display:flex;flex-direction:column;gap:12px')}><h2 style={S(H2P)}>{SUB_TITLE.prefs}</h2>{page('prefs', hush)}</div>
  </>);
  return page(tab);
}

/** The pages of a client's profile (overview, appointments, details, notes ...). The phone and the desktop drawer show the same ones. */
function ProfilePages({ c, view, setView, apFilter, setApFilter, openForm, setOpenForm, title, money = true }: {
  c: C; view: Sub; setView: (v: Sub) => void; apFilter: 'all' | 'upcoming' | 'past'; setApFilter: (f: 'all' | 'upcoming' | 'past') => void;
  openForm: string; setOpenForm: (id: string) => void; title?: boolean;
  /** Overview shows the total spent and the last and next visit. Off on a computer, where the side card shows them. */
  money?: boolean;
}) {
  const { row, d } = c;
  const card = LIST_CARD, rowCss = MENU_ROW;
  const appts = d.appts.filter((a) => (apFilter === 'all' ? true : apFilter === 'upcoming' ? a.upcoming : !a.upcoming));
  const groups: { month: string; items: typeof appts }[] = [];
  appts.forEach((a) => { const g = groups[groups.length - 1]; if (g && g.month === a.month) g.items.push(a); else groups.push({ month: a.month, items: [a] }); });
  const avg = row.visits ? Math.round(row.spentCents / row.visits) : 0;
  const pi = patchInfo(c.patchOn, d.today);
  const greyRow = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-radius:16px;background:#F4F5F7';
  const xBtn = 'flex:0 0 36px;width:36px;height:36px;border:0;border-radius:999px;background:transparent;display:flex;align-items:center;justify-content:center';
  return (<>
        {title && view !== 'home' && !openForm && <h2 style={S('margin:8px 0 0;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{SUB_TITLE[view]}</h2>}
        {view !== 'home' && !!c.notice && <Notice>{c.notice}</Notice>}

        {view === 'overview' && (<>
{money && (<>
          <section aria-label="Total spent" style={S('box-sizing:border-box;border-radius:24px;background:#0E1116;color:#FFFFFF;padding:22px 22px 20px')}>
            <div style={S('font-size:13px;opacity:0.7')}>Total spent</div>
            <div style={S('margin-top:4px;font-size:38px;line-height:1.1;font-weight:600;letter-spacing:-0.03em')}>{dollars(row.spentCents)}</div>
            <div style={S('margin-top:6px;font-size:14px;opacity:0.7')}>{plural(row.visits, 'visit') + (row.visits ? ', ' + dollars(Math.round(avg / 100) * 100) + ' on average' : '')}</div>
          </section>
          <section aria-label="Last and next visit" style={S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px')}>
            <div style={S(TILE)}><div style={S('font-size:13px;color:#5E6673')}>Last visit</div><div style={S('margin-top:4px;font-size:18px;font-weight:600;letter-spacing:-0.02em;overflow-wrap:anywhere')}>{row.last}</div></div>
            <div style={S('box-sizing:border-box;background:' + TONE.purple.bg + ';border-radius:16px;padding:16px;color:' + TONE.purple.fg)}><div style={S('font-size:13px;opacity:0.8')}>Next appointment</div><div style={S('margin-top:4px;font-size:18px;font-weight:600;letter-spacing:-0.02em;overflow-wrap:anywhere')}>{row.next}</div></div>
          </section>
          </>)}
          <div style={S(card + ';display:flex;flex-direction:column')} className="sum-rows">
            {([
              ['alerts', 'Allergies', c.allergies.length ? c.allergies.join(', ') : 'None recorded'],
              ['alerts', 'Patch test', pi.text],
              ['forms', 'Forms completed', String(d.forms.length)],
              ['notes', 'Notes', String(c.notes.length)],
            ] as [Sub, string, string][]).map(([v, l, t]) => (
              <button key={l} onClick={() => { setOpenForm(''); setView(v); }} style={S(rowCss)}>
                <span style={S('flex:1 1 auto;min-width:0;color:#5E6673')}>{l}</span>
                <span style={S('flex:0 1 auto;min-width:0;font-weight:500;text-align:right;overflow-wrap:anywhere')}>{t}</span>{CHEV}
              </button>
            ))}
          </div>
        </>)}

        {view === 'appointments' && (<>
          <div role="group" aria-label="Filter appointments" className="hscroll" style={S('display:flex;gap:8px;overflow-x:auto')}>
            {([['all', 'All'], ['upcoming', 'Upcoming'], ['past', 'Past']] as const).map(([id, l]) => <FilterChip key={id} phone on={apFilter === id} onClick={() => setApFilter(id)}>{l}</FilterChip>)}
          </div>
          {groups.map((g) => (
            <div key={g.month} style={S('display:flex;flex-direction:column;gap:10px')}>
              <h3 style={S('margin:6px 0 0;font-size:15px;font-weight:600;color:#5E6673')}>{g.month}</h3>
              {g.items.map((a) => {
                const st = visitStatus(a.status), strike = STRUCK.includes(a.status);
                return (
                  <Link key={a.id} href={a.href} aria-label={a.label + ', ' + a.services + ', ' + st.label} style={S('display:block;text-decoration:none;box-sizing:border-box;padding:14px 16px;border-radius:16px;' + (strike ? CARD_STRUCK : CARD_PLAIN))}>
                    <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px')}><span style={S('font-size:16px;font-weight:600')}>{a.label}</span><span style={S('font-size:15px;font-weight:500;flex:0 0 auto' + (strike ? ';text-decoration:line-through' : ''))}>{dollars(a.cents)}</span></div>
                    <div style={S('margin-top:2px;font-size:14px;overflow-wrap:anywhere' + (strike ? ';text-decoration:line-through' : ''))}>{(a.time ? a.time + ' · ' : '') + a.services + (a.staff ? ' with ' + a.staff : '')}</div>
                    <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px')}>
                      <Chip tone={st.tone}>{st.label}</Chip>
                      {!!a.pay && <span style={S('font-size:13px;opacity:0.85')}>{a.pay}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
          {appts.length === 0 && <Note>{apFilter === 'upcoming' ? 'Nothing coming up.' : apFilter === 'past' ? 'No past appointments.' : 'No appointments yet.'}</Note>}
        </>)}

        {view === 'details' && (<>
          <div style={S(card + ';display:flex;flex-direction:column')} className="sum-rows">
            {([['Name', row.name], ['Phone', row.phone || 'Not added'], ['Email', row.email || 'Not added'], ['Birthday', birthdayText(d.birthday)], ['Client since', d.since.replace('Client since ', '')]] as [string, string][]).map(([l, v]) => <div key={l} style={S('display:flex;justify-content:space-between;gap:12px;padding:14px 0;font-size:15px')}><span style={S('color:#5E6673')}>{l}</span><span style={S('font-weight:500;text-align:right;overflow-wrap:anywhere')}>{v}</span></div>)}
          </div>
          <button className="ghost" onClick={c.startEdit} style={S(OUTLINE + ';flex:0 0 auto')}>Edit details</button>
        </>)}

        {view === 'notes' && (
          <section style={S(CARD_M)}>
            {c.ask?.kind === 'note' && <AskRemove c={c} />}
            {c.notes.length === 0 && <p style={S('margin:0;font-size:14px;color:#5E6673')}>No notes yet.</p>}
            {c.notes.map((n) => (
              <div key={n.id} style={S(greyRow + ';align-items:flex-start')}>
                <span style={S('font-size:14px;overflow-wrap:anywhere;padding-top:6px')}>{n.text}</span>
                <button className="ghost" onClick={() => c.setAsk({ kind: 'note', key: n.id, label: n.text })} aria-label="Remove note" style={S(xBtn)}>{X}</button>
              </div>
            ))}
            <AddRow id="pf-note" value={c.noteDraft} onChange={c.setNoteDraft} onAdd={c.addNote} placeholder="Add a note" busy={c.busy} />
          </section>
        )}

        {view === 'alerts' && (<>
          <section style={S(CARD_M)}>
            <h3 style={S('margin:0;font-size:16px;font-weight:600')}>Allergies</h3>
            {c.ask?.kind === 'allergy' && <AskRemove c={c} />}
            {c.allergies.length === 0 && <p style={S('margin:0;font-size:14px;color:#5E6673')}>No allergies recorded.</p>}
            {c.allergies.map((a, i) => (
              <div key={a} style={S(greyRow)}>
                <span style={S('font-size:14px;overflow-wrap:anywhere;padding-top:2px')}>{a}</span>
                <button className="ghost" onClick={() => c.setAsk({ kind: 'allergy', key: String(i), label: a })} aria-label={'Remove ' + a} style={S(xBtn)}>{X}</button>
              </div>
            ))}
            <AddRow id="pf-all" value={c.allergyDraft} onChange={c.setAllergyDraft} onAdd={c.addAllergy} placeholder="Add an allergy" busy={c.busy} />
          </section>
          <section style={S(CARD_M)}>
            <h3 style={S('margin:0;font-size:16px;font-weight:600')}>Patch test</h3>
            <div style={S(greyRow)}>
              <Chip tone={PATCH_TONE[pi.tone]}>{pi.text}</Chip>
              {c.patchOn && <span style={S('font-size:13px;color:#5E6673')}>{'Tested ' + niceDate(c.patchOn)}</span>}
            </div>
            <Field label="Test date"><input type="date" value={c.patchOn ?? ''} max={d.today} onChange={(e) => { if (e.target.value) c.setPatch(e.target.value); }} style={FIELD_IN} /></Field>
            <div style={S('display:flex;gap:10px')}>
              <button onClick={c.recordPatch} disabled={c.busy} style={S(OUTLINE + dim(c.busy))}>Record today</button>
              {c.patchOn && <button className="ghost" onClick={() => c.setPatch(null)} disabled={c.busy} style={S(OUTLINE + ';color:#B42318' + dim(c.busy))}>Remove</button>}
            </div>
          </section>
        </>)}

        {view === 'formula' && (
          <section style={S(CARD_M)}>
            <h3 style={S('margin:0;font-size:16px;font-weight:600')}>Formula</h3>
            <label htmlFor="pf-formula" style={S('position:absolute;left:-9999px')}>Colour formula</label>
            <textarea id="pf-formula" value={c.formula} onChange={(e) => c.setFormula(e.target.value)} placeholder="No formula saved yet" rows={6} style={S('box-sizing:border-box;width:100%;resize:none;padding:12px 14px;border:1px solid #E6E8EC;border-radius:16px;background:#F4F5F7;font:inherit;font-size:15px;color:#0E1116')} />
            <button onClick={c.saveFormula} disabled={c.busy || c.formula === c.saved} style={S(OUTLINE_MD + dim(c.busy || c.formula === c.saved))}>{c.busy ? 'Saving…' : 'Save formula'}</button>
          </section>
        )}

        {view === 'forms' && !openForm && (<>
          {d.forms.length === 0 && <Note>No forms completed yet.</Note>}
          {d.forms.map((f) => {
            const [when, ...rest] = f.date.split(' · ');
            return (
              <button key={f.id} onClick={() => setOpenForm(f.id)} style={S('display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;padding:16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF;text-align:left;font:inherit;color:#0E1116;cursor:pointer')}>
                <span style={S('flex:0 0 44px;width:44px;height:44px;border-radius:16px;background:' + TONE.purple.bg + ';display:flex;align-items:center;justify-content:center')}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={TONE.purple.fg} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M9 9h6M9 13h6M9 17h3" /></svg></span>
                <span style={S('flex:1 1 auto;min-width:0')}>
                  <span style={S('display:block;font-size:16px;font-weight:600;letter-spacing:-0.01em;overflow-wrap:anywhere')}>{f.name}</span>
                  <span style={S('display:block;margin-top:2px;font-size:13px;color:#5E6673;overflow-wrap:anywhere')}>{when}</span>
                  {(rest.length > 0 || f.flagged) && <span style={S('display:flex;flex-wrap:wrap;gap:6px;margin-top:8px')}>
                    {rest.map((r) => <Chip key={r} tone="grey">{r}</Chip>)}
                    {f.flagged && <Chip tone="red">Reaction noted</Chip>}
                  </span>}
                </span>
                {CHEV}
              </button>
            );
          })}
          <Link href={'/clients/forms?c=' + row.id} style={S(OUTLINE + ';flex:0 0 auto')}>View forms</Link>
        </>)}
        {view === 'forms' && !!openForm && (() => {
          const f = d.forms.find((x) => x.id === openForm);
          if (!f) return null;
          const [when, ...rest] = f.date.split(' · ');
          // Unanswered questions and the signature are left out: the client was signed in to make the booking.
          const answers = f.answers.filter((a) => !/^signed$/i.test(a.k) && a.v !== 'No answer');
          return (<>
            <div>
              <h2 style={S('margin:8px 0 0;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;overflow-wrap:anywhere')}>{f.name}</h2>
              <p style={S('margin:6px 0 0;font-size:14px;color:#5E6673')}>{'Completed ' + when + (rest.length ? ' · ' + rest.join(' · ') : '')}</p>
            </div>
            {f.flagged && <div style={S('padding:12px 14px;border-radius:16px;background:' + TONE.red.bg + ';color:' + TONE.red.fg + ';font-size:13px;font-weight:600')}>A reaction was noted on this form.</div>}
            {answers.map((a, i) => (
              <AnswerBox key={i} label={a.k} muted={a.v === 'No answer'}>{a.v}</AnswerBox>
            ))}
          </>);
        })()}
        {view === 'prefs' && (
          <section style={S(CARD_M)}>
            <div style={S('display:flex;flex-direction:column')}>
              <SwitchRow id="pf-rem" title="Appointment reminders" sub="Text and email" on={c.reminders} toggle={() => c.toggle('reminders')} />
              <SwitchRow id="pf-mk" title="Marketing messages" sub="Offers and news" on={c.marketing} toggle={() => c.toggle('marketing')} last />
            </div>
          </section>
        )}
  </>);
}

/** The profile on a computer: the same layout as the phone, with the pages (overview, appointments, messages ...) behind the three dots. A page opens in the right-hand drawer. */
function Desktop({ c, initial }: { c: C; initial?: string }) {
  const { row, d } = c;
  const [chat, setChat] = useState(initial === 'messages');
  const [thread, setThread] = useState(d.messages);
  const [tab, setTabRaw] = useState<Tab>('overview');
  const [moved, setMoved] = useState(false);
  const [apFilter, setApFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [openForm, setOpenForm] = useState('');
  const [qa, setQa] = useState(false);
  const setTab = (t: Tab) => { c.setError(''); c.setNotice(''); setMoved(true); setTabRaw(t); };
  const edit = () => { setQa(false); c.startEdit(); };
  const cc = { ...c, startEdit: edit };
  const avg = row.visits ? Math.round(row.spentCents / row.visits) : 0;
  // A form open in Records steps back to the list first; otherwise back goes to Clients.
  const backBtn = openForm
    ? <button type="button" className="ghost" onClick={() => setOpenForm('')} aria-label="Back to records" style={S(RING)}>{BACK}</button>
    : <Link href="/clients" className="ghost" aria-label="Back to clients" style={S(RING)}>{BACK}</Link>;
  return (
    <div className="only-d d-cal cal-root desk-frame" style={S(DESK_FRAME)}>
      <div style={S('width:100%;max-width:1100px;margin:0 auto;display:flex;flex-direction:column;gap:24px')}>
        <header style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px')}>
          <div style={S('display:flex;align-items:center;gap:16px;min-width:0;flex:1 1 360px')}>{backBtn}<ProfileTop c={c} m={false} /></div>
          <ProfileActions c={c} m={false} onMore={() => setQa(true)} onMessages={() => setChat(true)} />
        </header>
        <Tabs m={false} label={'Show ' + c.first + "'s overview, visits, records or details"} value={tab} onChange={setTab} tabs={TABS} style=";align-self:flex-start;width:min(100%,560px)" />
        <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
          <div key={tab + openForm} className={moved ? 'tab-in' : undefined} style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:16px')}>
            {!!c.error && c.mode === 'view' && <FieldError>{c.error}</FieldError>}
            <TabBody c={cc} tab={tab} setTab={setTab} apFilter={apFilter} setApFilter={setApFilter} openForm={openForm} setOpenForm={setOpenForm} wide />
          </div>
          {/* Like the Your booking card at checkout: the figures that matter most, in one white card that stays in view. */}
          <aside aria-label="At a glance" style={S('flex:1 1 300px;max-width:360px;min-width:0;position:sticky;top:24px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
            <div>
              <div style={S('font-size:13px;color:#5E6673')}>Total spent</div>
              <div style={S('margin-top:4px;font-size:32px;line-height:1.1;font-weight:600;letter-spacing:-0.03em;font-variant-numeric:tabular-nums')}>{dollars(row.spentCents)}</div>
              <div style={S('margin-top:6px;font-size:13.5px;color:#5E6673')}>{plural(row.visits, 'visit') + (row.visits ? ', ' + dollars(Math.round(avg / 100) * 100) + ' on average' : '')}</div>
            </div>
            <dl style={S('margin:0;display:flex;flex-direction:column')}>
              {([['Last visit', row.last], ['Next appointment', row.next], ['Client since', d.since.replace('Client since ', '')]] as [string, string][]).map(([l, v]) => (
                <div key={l} style={S(KV_ROW)}><dt style={S('color:#5E6673')}>{l}</dt><dd style={S('margin:0;text-align:right;font-weight:500;overflow-wrap:anywhere')}>{v}</dd></div>
              ))}
            </dl>
            <button type="button" className="ghost" onClick={edit} style={S(OUTLINE_MD + ';width:100%')}>Edit details</button>
          </aside>
        </div>
      </div>
      {c.mode !== 'view' && <Mobile c={c} drawer />}
      {qa && (
        <div className="m-cal cal-root m-drawer">
          <QuickActions onClose={() => setQa(false)}>
            <QaGroup first>
              <button onClick={edit} style={S(QA_ITEM)}>Edit details</button>
              <Link href={'/clients/forms?c=' + row.id} style={S(QA_ITEM)}>View forms</Link>
            </QaGroup>
          </QuickActions>
        </div>
      )}
      {chat && (
        <div className="m-cal cal-root m-drawer">
          <div role="dialog" data-layer="right" aria-label={SUB_TITLE.messages} style={S(PAGE)}>
            <ChatPanel fill clientId={row.id} name={row.name} first={c.first} initial={thread} send={(t) => sendClientMessage(row.id, t)} onSent={(m) => setThread((x) => [...x, m])} onBack={() => setChat(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

function Mobile({ c, initial, drawer }: { c: C; initial?: string; drawer?: boolean }) {
  const { row, d } = c;
  const [chat, setChat] = useState(initial === 'messages');
  const [thread, setThread] = useState(d.messages);
  const [tab, setTabRaw] = useState<Tab>('overview');
  const [moved, setMoved] = useState(false);
  const [qa, setQa] = useState(false);
  const [apFilter, setApFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [openForm, setOpenForm] = useState('');
  const [eqa, setEqa] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const setTab = (t: Tab) => { c.setError(''); c.setNotice(''); setMoved(true); setTabRaw(t); };
  // An open form or Edit details slides forward, and back again, like the steps of a booking; switching tabs eases the tab in instead.
  // Nothing slides on the first load, when the whole page is fading in.
  const place = c.mode === 'edit' ? 'edit' : openForm ? 'form' : 'home';
  const depth = place === 'home' ? 0 : 1;
  const trip = useRef({ place, depth, dir: '' });
  if (trip.current.place !== place) trip.current = { place, depth, dir: depth < trip.current.depth ? ' bk-slide-b' : ' bk-slide-f' };
  const slide = drawer ? '' : trip.current.dir;
  // A form or Edit details opens at its top; going back keeps the profile where it was.
  useEffect(() => { if (place !== 'home') mainRef.current?.scrollTo({ top: 0 }); }, [place]);
  // The name in the top bar fades in only once their own name has scrolled away, so it is never shown twice.
  const [stuck, setStuck] = useState(false);
  const sheet = (title: string, body: React.ReactNode, onClose: () => void) => (
    <BottomSheet label={title} onClose={onClose} z={6} maxHeight="none" gap={6} handleGap={12}>
        <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px')}><h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{title}</h2><button onClick={onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button></div>
        {body}
      </BottomSheet>
  );
  const page = "position:relative;width:100%;height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;color:#0E1116;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4;";

  // Editing takes over the page (on desktop, it slides in from the right instead).
  if (c.mode === 'edit') {
    const inner = (
      <>
        <header className="fe-t" style={S('flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:20px 20px 12px')}>
          <button onClick={() => { c.setMode('view'); c.setError(''); }} aria-label="Back" style={S(RING)}>{BACK}</button>
          <h1 style={S('margin:0;flex:1 1 auto;font-size:20px;font-weight:600;letter-spacing:-0.025em')}>Edit details</h1>
        </header>
        <main key={place} ref={mainRef} className={'page' + slide} style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:8px 20px 20px;display:flex;flex-direction:column;gap:12px')}>
          <Field label="Full name"><input type="text" value={c.ed.name} onChange={(e) => { c.setEd({ ...c.ed, name: e.target.value }); c.setError(''); }} style={FIELD_IN} /></Field>
          <Field label="Email"><input type="email" inputMode="email" value={c.ed.email} onChange={(e) => { c.setEd({ ...c.ed, email: e.target.value }); c.setError(''); }} placeholder="name@example.com" style={FIELD_IN} /></Field>
          <Field label="Phone"><input type="tel" inputMode="tel" value={c.ed.phone} onChange={(e) => { c.setEd({ ...c.ed, phone: phoneInput(e.target.value) }); c.setError(''); }} placeholder="Optional" style={FIELD_IN} /></Field>
          <Field label="Birthday (optional)">
            <div style={S('display:flex;gap:10px;margin-top:2px')}>
              <select aria-label="Birthday day" value={c.ed.bd} onChange={(e) => { c.setEd({ ...c.ed, bd: e.target.value }); c.setError(''); }} style={{ ...FIELD_IN, width: 84, flex: '0 0 84px' }}><option value="">Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select>
              <select aria-label="Birthday month" value={c.ed.bm} onChange={(e) => { c.setEd({ ...c.ed, bm: e.target.value }); c.setError(''); }} style={{ ...FIELD_IN, flex: '1 1 auto', minWidth: 0 }}><option value="">Month</option>{MONTHS_FULL.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select>
            </div>
          </Field>
        </main>
        <div className="fe-b" style={S(BAR)}>
          {!!c.error && <FieldError>{c.error}</FieldError>}
          <div style={S('display:flex;gap:10px')}>
            <button onClick={() => setEqa(true)} aria-label="More actions" aria-haspopup="dialog" style={S(RING + ';flex:0 0 52px;width:52px;height:52px')}>{DOTS}</button>
            <button onClick={c.saveEdit} disabled={c.busy} style={S(BLACK + dim(c.busy))}>{c.busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </div>
        {eqa && sheet('More actions', !c.confirmDel ? (
          <div style={S('display:flex;flex-direction:column')}>
            <button onClick={() => c.setConfirmDel(true)} style={S(MENU_ROW + ';color:#B42318')}>Remove client</button>
          </div>
        ) : (
          <ConfirmBox label="Confirm removal" title={'Remove ' + row.name + ' for good?'} body="Only possible when they have no appointments or sales. Their notes go too." error={c.error} action="Remove client" onAction={c.removeClient} busy={c.busy} onKeep={() => { c.setConfirmDel(false); setEqa(false); }} />
        ), () => { c.setConfirmDel(false); setEqa(false); })}
      </>
    );
    return drawer
      ? <div className="m-cal cal-root m-drawer"><div role="dialog" data-layer="right" aria-label="Edit details" style={S(PAGE)}>{inner}</div></div>
      : <div className="only-m m-cal cal-root" style={S(page + 'background:#F4F5F7')}>{inner}</div>;
  }

  const fade = 'display:block;transition:opacity var(--t-base) var(--ease);opacity:' + (stuck || openForm ? 1 : 0);
  return (
    <div className="only-m m-cal cal-root" style={S(page + 'background:#F4F5F7')}>
      <header className="fe-t" style={S('flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:20px 20px 12px;border-bottom:1px solid ' + (stuck || openForm ? '#E6E8EC' : 'transparent') + ';transition:border-color var(--t-base) var(--ease)')}>
        {openForm
          ? <button onClick={() => { setOpenForm(''); c.setError(''); c.setNotice(''); }} aria-label="Back to records" style={S(RING)}>{BACK}</button>
          : <Link href="/clients" aria-label="Back to clients" style={S(RING)}>{BACK}</Link>}
        <div aria-hidden={!(stuck || openForm)} style={S('flex:1 1 auto;min-width:0;font-size:18px;font-weight:600;letter-spacing:-0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + fade)}>{row.name}</div>
      </header>
      <main key={place} ref={mainRef} onScroll={(e) => setStuck(e.currentTarget.scrollTop > 64)} className={'page' + slide} style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:8px 20px 24px;display:flex;flex-direction:column;gap:16px')}>
        {!!c.error && <FieldError>{c.error}</FieldError>}
        {openForm ? (
          <TabBody c={c} tab="records" setTab={setTab} apFilter={apFilter} setApFilter={setApFilter} openForm={openForm} setOpenForm={setOpenForm} wide={false} />
        ) : (<>
          <ProfileTop c={c} m />
          <ProfileActions c={c} m onMore={() => setQa(true)} onMessages={() => setChat(true)} />
          <Tabs m label={'Show ' + c.first + "'s overview, visits, records or details"} value={tab} onChange={setTab} tabs={TABS} />
          <div key={tab} className={moved ? 'tab-in' : undefined} style={S('display:flex;flex-direction:column;gap:16px;flex:0 0 auto')}>
            <TabBody c={c} tab={tab} setTab={setTab} apFilter={apFilter} setApFilter={setApFilter} openForm={openForm} setOpenForm={setOpenForm} wide={false} />
          </div>
        </>)}
      </main>
      <MobileTabs active="clients" />
      {chat && <ChatPage label={'Message ' + c.first} clientId={row.id} name={row.name} first={c.first} initial={thread} send={(t) => sendClientMessage(row.id, t)} onSent={(m) => setThread((x) => [...x, m])} onBack={() => setChat(false)} />}
      {qa && (
        <QuickActions onClose={() => setQa(false)}>
          <QaGroup first>
            <button onClick={() => { setQa(false); c.startEdit(); }} style={S(QA_ITEM)}>Edit details</button>
            <Link href={'/clients/forms?c=' + row.id} style={S(QA_ITEM)}>View forms</Link>
          </QaGroup>
        </QuickActions>
      )}
    </div>
  );
}

export function ProfileView({ data, initial }: { data: ProfileData; initial?: string }) {
  const c = useProfile(data);
  return (<>
    {c.narrow !== false && <Mobile c={c} initial={initial} />}
    {c.narrow !== true && <Desktop c={c} initial={initial} />}
  </>);
}
