import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Edition, EditionDetails, FeePolicy } from '../../lib/types';
import { feePolicyText } from '../../lib/data';
import { useSite } from '../../lib/store';
import { ErrorLine, F, Pill, Repeater, saveRow, Toggle, uploadFile, useTable } from './kit';
import { HOME_SECTIONS } from '../../sections/EventInfo';
import { TRACK_VISUALS } from '../../lib/types';

type Txt = { text: string };
const txt = (a?: Txt[]) => a ?? [];

/** One collapsible block of the event page, with a Shown / Hidden pill. */
function Block({ title, shown, hint, children, open, onToggle }: { title: string; shown: boolean; hint?: string; children: ReactNode; open: boolean; onToggle: () => void }) {
  return (
    <section className="rounded-2xl border border-line bg-surface">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left md:px-6">
        <span className="flex flex-wrap items-center gap-3">
          <span className="text-[17px] font-medium">{title}</span>
          {shown ? <Pill tone="on">On the site</Pill> : <Pill tone="off">Hidden until filled</Pill>}
        </span>
        <span className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden>
          ▾
        </span>
      </button>
      {open && (
        <div className="border-t border-line px-5 py-5 md:px-6">
          {hint && <p className="-mt-1 mb-4 text-[13px] text-muted">{hint}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
        </div>
      )}
    </section>
  );
}

const has = (s?: string) => !!s?.trim();

export default function EventPageAdmin() {
  const { rows, refresh } = useTable<Edition>('editions', 'number');
  const { reload } = useSite();
  const [id, setId] = useState<string>('');
  const [e, setE] = useState<Edition | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [open, setOpen] = useState<string>('sections');

  useEffect(() => {
    if (!id && rows.length) setId((rows.find((r) => r.is_current) ?? rows[0]).id);
  }, [rows, id]);
  useEffect(() => {
    const r = rows.find((x) => x.id === id);
    if (r) {
      setE({ ...r, details: { ...(r.details ?? {}) } });
      setDirty(false);
    }
  }, [id, rows]);

  const d: EditionDetails = useMemo(() => e?.details ?? {}, [e]);
  if (!e) return <p className="text-muted">Loading…</p>;

  const setD = (p: Partial<EditionDetails>) => {
    setE({ ...e, details: { ...d, ...p } });
    setDirty(true);
    setOk(false);
  };
  const setEd = (p: Partial<Edition>) => {
    setE({ ...e, ...p });
    setDirty(true);
    setOk(false);
  };
  const block = (key: string) => ({ open: open === key, onToggle: () => setOpen(open === key ? '' : key) });

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await saveRow('editions', {
        id: e.id,
        details: e.details,
        fee_npr: e.fee_npr,
        fee_policy: e.fee_policy ?? 'after_selection',
        timeline: e.timeline,
        prizes: e.prizes,
        venue: e.venue || null,
        audience: e.audience,
        registration_open: e.registration_open,
      });
      await refresh();
      reload();
      setDirty(false);
      setOk(true);
    } catch (x) {
      setMsg((x as Error).message);
    }
    setBusy(false);
  };

  const weights = (d.judging ?? []).reduce((s, r) => s + (parseFloat(r.weight) || 0), 0);
  const text = (k: keyof EditionDetails, label: string, opts: { area?: number; wide?: boolean; placeholder?: string } = {}) => (
    <F label={label} wide={opts.wide ?? !!opts.area}>
      {opts.area ? (
        <textarea className="field" rows={opts.area} placeholder={opts.placeholder} value={(d[k] as string) ?? ''} onChange={(x) => setD({ [k]: x.target.value })} />
      ) : (
        <input className="field" placeholder={opts.placeholder} value={(d[k] as string) ?? ''} onChange={(x) => setD({ [k]: x.target.value })} />
      )}
    </F>
  );
  const lines = (k: 'eligibility' | 'prizeItems' | 'safety' | 'sponsorRules', label: string, placeholder: string) => (
    <F label={label} wide>
      <Repeater<Txt> value={txt(d[k])} onChange={(v) => setD({ [k]: v })} blank={{ text: '' }} fields={[{ key: 'text', label: 'Line', placeholder }]} />
    </F>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4 md:px-6">
        <div>
          <h2 className="text-[20px] font-medium tracking-[-0.015em]">Event page</h2>
          <p className="text-[13px] text-muted">Everything visitors read about the event. Empty sections stay hidden on the site.</p>
        </div>
        <label className="flex items-center gap-2 text-[14px]">
          Edition
          <select className="field h-10 w-auto" value={id} onChange={(x) => setId(x.target.value)}>
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
                {r.is_current ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <Block title="What shows on the home page" shown={true} hint="Untick a section to hide it from the home page. A ticked section still stays hidden while it has no content." {...block('sections')}>
        <div className="grid grid-cols-1 gap-2 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_SECTIONS.map((s) => {
            const on = !(d.hidden ?? []).includes(s.id);
            return (
              <label key={s.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${on ? 'border-accent/50 bg-accent/[0.06]' : 'border-line opacity-70'}`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
                  checked={on}
                  onChange={(x) => {
                    const h = new Set(d.hidden ?? []);
                    if (x.target.checked) h.delete(s.id);
                    else h.add(s.id);
                    setD({ hidden: [...h] });
                  }}
                />
                <span>
                  <span className="block text-[14.5px]">{s.label}</span>
                  {s.hint && <span className="block text-[12px] text-muted">{s.hint}</span>}
                </span>
              </label>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="button" className="btn btn-ghost h-9 px-4 text-[13px]" onClick={() => setD({ hidden: [] })}>
            Show all
          </button>
          <span className="self-center text-[12.5px] text-muted">The gallery has its own switch in the Gallery tab.</span>
        </div>
      </Block>

      <Block title="Name, tagline and facts strip" shown={true} hint="The facts strip under the top banner shows the date, place, who, length, team size, fee and places." {...block('basics')}>
        {text('fullName', 'Full name (e.g. Nepal Innovation, Research & eXperimentation)', { wide: true })}
        {text('tagline', 'Tagline', { placeholder: 'From pressure to possibility' })}
        {text('organiser', 'Organised by', { placeholder: 'Blink Buzz Creation' })}
        {text('dateNote', 'Date note under the date (e.g. 16 Magh 2083)')}
        {text('hours', 'Length (e.g. 9 hours)')}
        {text('places', 'Places (e.g. About 80)')}
        <F label="Venue (shown on the site)">
          <input className="field" value={e.venue ?? ''} onChange={(x) => setEd({ venue: x.target.value })} placeholder="Kathmandu (venue to be confirmed)" />
        </F>
        <F label="Who can join (one line)" wide>
          <input className="field" value={e.audience ?? ''} onChange={(x) => setEd({ audience: x.target.value })} />
        </F>
        <p className="text-[13px] text-muted sm:col-span-2">Date, start time, team size and grades are in the Editions tab. The site name and logo are in the Brand tab.</p>
      </Block>

      <Block title="Fee and registration" shown={true} {...block('fee')}>
        <F label="Fee per team in NPR (0 = free)">
          <input className="field" type="number" min={0} value={e.fee_npr} onChange={(x) => setEd({ fee_npr: Math.max(0, +x.target.value) })} />
        </F>
        <F label="When is the fee paid?">
          <select className="field" value={e.fee_policy ?? 'after_selection'} onChange={(x) => setEd({ fee_policy: x.target.value as FeePolicy })}>
            <option value="after_selection">After the team is selected (apply free)</option>
            <option value="on_apply_refundable">When applying, refunded if not selected</option>
            <option value="on_apply_nonrefundable">When applying, not refundable</option>
          </select>
        </F>
        <p className="rounded-xl border border-line bg-bg/40 p-3 text-[14px] sm:col-span-2">
          <span className="text-muted">The site says: </span>
          {feePolicyText(e.fee_npr, e.fee_policy)}
        </p>
        <div className="sm:col-span-2">
          <Toggle on={!!e.registration_open} onChange={(v) => setEd({ registration_open: v })} title="Registration open" hint="Off hides the form and shows ‘Get notified’ instead." />
        </div>
      </Block>

      <Block title="About and why it matters" shown={has(d.about) || has(d.statFigure)} {...block('about')}>
        {text('about', 'About the event (a blank line starts a new paragraph)', { area: 6 })}
        {text('disclaimer', 'Note under About (e.g. NIRX is not a mental health service…)', { area: 2 })}
        {text('statFigure', 'Key figure (e.g. 11.6%)')}
        {text('statSource', 'Source of the figure')}
        {text('statText', 'What the figure means', { area: 2 })}
        {text('statCaveat', 'Caveat (e.g. One study in one city, not a national figure)', { wide: true })}
      </Block>

      <Block title="Who can join" shown={!!d.eligibility?.some((x) => has(x.text))} hint="The fee line is added under this list automatically." {...block('who')}>
        {lines('eligibility', 'One line per rule', 'e.g. No programming experience needed')}
      </Block>

      <Block title="Challenge areas" shown={!!d.challenges?.some((c) => has(c.name))} hint="The problems teams choose from. The AI / FinTech tracks in the 3D brain are separate (Tracks tab)." {...block('challenges')}>
        {text('challengeTitle', 'Heading', { placeholder: 'Five challenge areas.' })}
        {text('challengeIntro', 'Intro line', { area: 2 })}
        <F label="Challenges" wide>
          <div className="space-y-2">
            {(d.challenges ?? []).map((c, i) => {
              const upd = (p: Partial<typeof c>) => setD({ challenges: (d.challenges ?? []).map((x, j) => (j === i ? { ...x, ...p } : x)) });
              return (
                <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1.4fr_auto_auto_auto]">
                  <input className="field h-11" placeholder="Name" aria-label="Name" value={c.name} onChange={(x) => upd({ name: x.target.value })} />
                  <input className="field h-11" placeholder="One line" aria-label="One line" value={c.text} onChange={(x) => upd({ text: x.target.value })} />
                  <input className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-transparent" type="color" aria-label="Colour" value={c.color || '#ff8a00'} onChange={(x) => upd({ color: x.target.value })} />
                  <select className="field h-11 w-auto" aria-label="Picture" value={c.visual || 'idea'} onChange={(x) => upd({ visual: x.target.value })}>
                    {TRACK_VISUALS.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-ghost h-11 px-4 text-[13px]" onClick={() => setD({ challenges: (d.challenges ?? []).filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </div>
              );
            })}
            <button type="button" className="text-[14px] text-accent hover:underline" onClick={() => setD({ challenges: [...(d.challenges ?? []), { name: '', text: '', color: '#ff8a00', visual: 'idea' }] })}>
              + Add challenge
            </button>
          </div>
        </F>
      </Block>

      <Block title="How it works" shown={true} hint="Empty = the four standard steps." {...block('steps')}>
        <F label="Steps" wide>
          <Repeater value={d.steps ?? []} onChange={(v) => setD({ steps: v })} blank={{ title: '', text: '' }} fields={[{ key: 'title', label: 'Step', placeholder: 'Register' }, { key: 'text', label: 'What happens' }]} />
        </F>
      </Block>

      <Block title="Key dates" shown={e.timeline.some((t) => has(t.label))} hint="Dates as YYYY-MM-DD show as “30 Jan 2027”; any other text (TBA, Within 30 days) shows as written." {...block('dates')}>
        <F label="Dates" wide>
          <Repeater value={e.timeline} onChange={(v) => setEd({ timeline: v })} blank={{ date: '', label: '' }} fields={[{ key: 'date', label: 'Date', placeholder: '2027-01-22 or TBA' }, { key: 'label', label: 'What happens' }]} />
        </F>
      </Block>

      <Block title="Event-day schedule" shown={!(d.hidden ?? []).includes('schedule') && !!d.schedule?.length} {...block('schedule')}>
        <div className="sm:col-span-2">
          <Toggle
            on={!(d.hidden ?? []).includes('schedule')}
            onChange={(v) => setD({ hidden: v ? (d.hidden ?? []).filter((x) => x !== 'schedule') : [...new Set([...(d.hidden ?? []), 'schedule'])] })}
            title="Publish the schedule"
            hint="Keep it off until the timings are final. Same as the tick in “What shows on the home page”."
          />
        </div>
        {text('scheduleNote', 'Note above the schedule (e.g. Indicative until the venue is confirmed)', { wide: true })}
        <F label="Sessions" wide>
          <Repeater value={d.schedule ?? []} onChange={(v) => setD({ schedule: v })} blank={{ time: '', length: '', session: '' }} fields={[{ key: 'time', label: 'Time', placeholder: '09:00' }, { key: 'length', label: 'Length', placeholder: '45 min' }, { key: 'session', label: 'Session' }]} />
        </F>
      </Block>

      <Block title="Judging" shown={!!d.judging?.length} {...block('judging')}>
        {text('judgingNote', 'Who judges (e.g. at least three independent judges; partners do not score)', { area: 2 })}
        <F label={`Criteria and weight in % (total ${weights}%)`} wide>
          <Repeater value={d.judging ?? []} onChange={(v) => setD({ judging: v })} blank={{ name: '', weight: '' }} fields={[{ key: 'name', label: 'Criterion' }, { key: 'weight', label: 'Weight %', placeholder: '20' }]} />
          {weights !== 100 && (d.judging?.length ?? 0) > 0 && <span className="mt-1.5 block text-[13px] text-[#ffcf5a]">The weights add up to {weights}%, not 100%.</span>}
        </F>
      </Block>

      <Block title="Prizes" shown={!!d.prizeItems?.some((x) => has(x.text)) || e.prizes.length > 0} {...block('prizes')}>
        <F label="Prize amounts (optional; add when confirmed)" wide>
          <Repeater value={e.prizes} onChange={(v) => setEd({ prizes: v })} blank={{ place: '', reward: '' }} fields={[{ key: 'place', label: 'Place', placeholder: 'Winner' }, { key: 'reward', label: 'Reward', placeholder: 'NPR 40,000' }]} />
        </F>
        {lines('prizeItems', 'What every team can win', 'e.g. Certificates for every participant')}
        {text('prizeNote', 'Note (e.g. prizes for under-18s go to a guardian or as learning credits)', { area: 2 })}
      </Block>

      <Block title="Safety" shown={!!d.safety?.some((x) => has(x.text))} {...block('safety')}>
        {lines('safety', 'One line per measure', 'e.g. A first aider on site all day')}
      </Block>

      <Block title="Partner with us" shown={!!d.packages?.length || has(d.inKind)} {...block('partner')}>
        <F label="Sponsor packages" wide>
          <Repeater value={d.packages ?? []} onChange={(v) => setD({ packages: v })} blank={{ name: '', price: '', slots: '' }} fields={[{ key: 'name', label: 'Package' }, { key: 'price', label: 'Price', placeholder: 'NPR 40,000' }, { key: 'slots', label: 'Slots', placeholder: '3' }]} />
        </F>
        {text('inKind', 'In-kind partners line', { area: 2 })}
        {lines('sponsorRules', 'Sponsor rules', 'e.g. Sponsors present prizes but do not pick winners')}
        <F label="Sponsorship proposal PDF" wide>
          <div className="flex flex-wrap items-center gap-2">
            <input className="field min-w-[240px] flex-1" placeholder="Link to the PDF, or upload it" value={d.proposalUrl ?? ''} onChange={(x) => setD({ proposalUrl: x.target.value })} />
            <label className="btn btn-ghost h-11 cursor-pointer px-4 text-[13px]">
              Upload PDF
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={async (x) => {
                  const f = x.target.files?.[0];
                  x.target.value = '';
                  if (!f) return;
                  try {
                    setD({ proposalUrl: await uploadFile(f, 'docs') });
                  } catch (err) {
                    setMsg((err as Error).message);
                  }
                }}
              />
            </label>
          </div>
          <span className="mt-1.5 block text-[12.5px] text-muted">Keep the budget, cost per student and impression targets in the PDF only, not on the site.</span>
        </F>
      </Block>

      <Block title="Contact" shown={true} hint="The email comes from Settings → Contact email. Phone numbers also show in the footer." {...block('contact')}>
        <F label="People to call" wide>
          <Repeater value={d.contacts ?? []} onChange={(v) => setD({ contacts: v })} blank={{ name: '', phone: '' }} fields={[{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone', placeholder: '98XXXXXXXX' }]} />
        </F>
      </Block>

      <div className="glass sticky bottom-4 z-20 flex items-center justify-end gap-4 rounded-2xl p-3">
        <ErrorLine msg={msg} />
        {dirty && <span className="text-[14px] text-muted">Unsaved changes</span>}
        {ok && !dirty && <span className="text-[14px] text-accent">Saved. Live for every visitor.</span>}
        <button className="btn btn-primary" onClick={save} disabled={busy || !dirty}>
          {busy ? 'Saving…' : 'Save event page'}
        </button>
      </div>
    </div>
  );
}
