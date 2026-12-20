'use client';
import { BLACK, FIELD_IN, Field, dim } from '@/components/ui';
import { dollars } from '@/lib/format';
import { decimalInput } from '@/lib/numeric';
import { S } from '../calendar/pickers';
import { CardItem, CardList, CardRow, CardRows, ClientCard, ClientStep, DetailRows, ICONS, PageFlow, ROW, StepShell, TICK, Tiles, useSteps } from '../calendar/wizardUi';
import { DISC_PCTS, NO_DISC, TIP_OPTS, discountCents } from './shared';
import type { SalesCtl } from './SalesView';

const I_CARD = <><rect x="3.5" y="6" width="17" height="12" rx="2.5" /><path d="M3.5 10.5h17" /></>;

/** The phone's new sale as steps: client, service, payment, discount and tip when switched on, then a summary. */
export function NewSaleFlow({ c }: { c: SalesCtl }) {
  const nw = c.nw;
  const kinds = ['client', 'service', 'payment', ...(c.canDiscount ? ['discount'] : []), ...(c.askTip ? ['tip'] : []), 'summary'] as const;
  const last = kinds.length - 1;
  const { step, jump, forward, back } = useSteps(last, () => c.setError(''));
  const kind = kinds[step];
  const at = (k: string) => (kinds as readonly string[]).indexOf(k);
  const titles: Record<string, string> = { client: 'Select client', service: 'Select service', payment: 'Payment method', discount: 'Discount', tip: 'Tip', summary: 'Summary' };
  const svc = c.services.find((x) => x.id === nw.service) ?? null;
  const tipPct = c.askTip ? parseInt(nw.tip, 10) || 0 : 0;
  const tipAmt = svc ? Math.round(svc.priceCents * tipPct / 100) : 0;
  const disc = svc && c.canDiscount ? discountCents(svc.priceCents, nw.disc) : 0;
  const total = svc ? svc.priceCents - disc + tipAmt : 0;
  const methodLabel = c.methods.find((m) => m.id === nw.method)?.label ?? '';
  const ready = () => (kind === 'client' && !nw.client.trim() ? "Add the client's name." : kind === 'service' && !nw.service ? 'Choose a service.' : '');
  const next = () => { const e = ready(); if (e) { c.setError(e); return; } forward(); };
  const dv = nw.disc.kind === 'none' ? 'none' : nw.disc.kind === 'amount' ? 'amount' : nw.disc.value;
  const discText = nw.disc.kind === 'none' || !disc ? 'No discount' : (nw.disc.kind === 'percent' ? nw.disc.value + '% off' : dollars(disc) + ' off') + (nw.disc.note ? ' (' + nw.disc.note + ')' : '');

  // The side card on a computer: the client, the service and how it is paid, then the total. The summary lists it all, so there only the total stays.
  const card = (<>
    {kind !== 'summary' && (svc ? <CardList><CardItem name={svc.name} price={dollars(svc.priceCents)} /></CardList> : <p style={S('margin:0;color:var(--sub,#5E6673);font-size:14px')}>No service yet.</p>)}
    <CardRows>
      {kind !== 'summary' && !!nw.client.trim() && <CardRow label="Client">{nw.client.trim()}</CardRow>}
      {kind !== 'summary' && at('payment') < step && !!methodLabel && <CardRow label="Paid by">{methodLabel}</CardRow>}
      {kind !== 'summary' && disc > 0 && <CardRow label="Discount">{'-' + dollars(disc)}</CardRow>}
      {kind !== 'summary' && tipAmt > 0 && <CardRow label="Tip">{dollars(tipAmt)}</CardRow>}
      <CardRow label="Total" big>{dollars(total)}</CardRow>
    </CardRows>
  </>);
  return (
    <PageFlow name="New sale" card="This sale">
    <StepShell card={card} step={step} titles={kinds.map((k) => titles[k])} onBack={back} onClose={c.cancel} error={c.error}
      actions={kind === 'summary' ? [] : [{ label: 'Continue', onClick: next, grey: !!ready() }]}
      bar={kind === 'summary' ? <button type="button" onClick={c.createSale} disabled={c.busy} style={S(BLACK + ';flex:0 0 auto;width:100%' + dim(c.busy))}>{c.busy ? 'Saving…' : 'Record sale'}</button> : undefined}>
      {kind === 'client' && <ClientStep name={nw.client} clientId={nw.clientId} recent={[]} onChange={(name, id) => { c.setNw({ ...nw, client: name, clientId: id }); c.setError(''); }} />}

      {kind === 'service' && (
        <div role="group" aria-label="Service" style={S('display:flex;flex-direction:column')}>
          {c.services.map((x) => { const on = nw.service === x.id; return (
            <button key={x.id} onClick={() => { c.setNw({ ...nw, service: on ? null : x.id }); c.setError(''); }} aria-pressed={on} style={S(ROW(on))}>
              <span style={S('flex:1 1 auto;min-width:0;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{x.name}</span>
              <span style={S('flex:0 0 auto;font-size:14px;color:var(--sub,#5E6673)')}>{dollars(x.priceCents)}</span>
              {on && TICK}
            </button>
          ); })}
        </div>
      )}

      {kind === 'payment' && (<>
        <Tiles label="Payment method" options={c.methods.map((m) => [m.id, m.label] as const)} value={nw.method} onPick={(v) => c.setNw({ ...nw, method: v })} />
        {nw.method === 'gift_card' && <Field label="Gift card code" htmlFor="ns-code"><input id="ns-code" type="text" value={nw.code} onChange={(e) => c.setNw({ ...nw, code: e.target.value })} placeholder="Gift card code" style={FIELD_IN} /></Field>}
      </>)}

      {kind === 'discount' && (<>
        <Tiles label="Discount" options={[['none', 'None'], ...DISC_PCTS.map((v) => [v, v + '% off'] as const), ['amount', '$ off']] as readonly (readonly [string, string])[]} value={dv}
          onPick={(v) => c.setNw({ ...nw, disc: v === 'none' ? NO_DISC : v === 'amount' ? { ...nw.disc, kind: 'amount', value: nw.disc.kind === 'amount' ? nw.disc.value : '' } : { ...nw.disc, kind: 'percent', value: v } })} />
        {nw.disc.kind === 'amount' && <Field label="Amount off in dollars" htmlFor="ns-amt"><input id="ns-amt" inputMode="decimal" value={nw.disc.value} onChange={(e) => c.setNw({ ...nw, disc: { ...nw.disc, value: decimalInput(e.target.value) } })} placeholder="Like 10 or 7.50" style={FIELD_IN} /></Field>}
        {nw.disc.kind !== 'none' && <Field label="Reason (optional)" htmlFor="ns-note"><input id="ns-note" maxLength={60} value={nw.disc.note} onChange={(e) => c.setNw({ ...nw, disc: { ...nw.disc, note: e.target.value } })} placeholder="For example, staff discount" style={FIELD_IN} /></Field>}
      </>)}

      {kind === 'tip' && <Tiles label="Tip" options={TIP_OPTS} value={nw.tip} onPick={(v) => c.setNw({ ...nw, tip: v })} />}

      {kind === 'summary' && (<>
        <ClientCard name={nw.client} existing={!!nw.clientId} onChange={() => jump(0)} />
        <DetailRows go={jump} rows={[
          { icon: ICONS.scissors, text: svc ? svc.name + ', ' + dollars(svc.priceCents) : 'No service', step: at('service') },
          { icon: I_CARD, text: methodLabel, step: at('payment') },
          ...(c.canDiscount ? [{ icon: ICONS.tag, text: discText, step: at('discount') }] : []),
          ...(c.askTip ? [{ icon: ICONS.time, text: tipAmt ? dollars(tipAmt) + ' tip' : 'No tip', step: at('tip') }] : []),
        ]} />
        <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:4px 4px 0')}><span style={S('font-size:15px;font-weight:600')}>Total</span><span style={S('font-size:26px;font-weight:600;letter-spacing:-0.02em')}>{dollars(total)}</span></div>
      </>)}
    </StepShell>
    </PageFlow>
  );
}
