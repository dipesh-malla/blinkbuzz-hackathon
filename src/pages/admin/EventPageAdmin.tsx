import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Edition, EditionDetails, FeePolicy } from '../../lib/types';
import { feePolicyText, fillTokens } from '../../lib/data';
import { useSite } from '../../lib/store';
import { ErrorLine, F, Pill, Repeater, saveRow, Toggle, uploadFile, useTable } from './kit';
import { DEFAULT_TONES, FIXED_TONE, HOME_SECTIONS, TONES } from '../../sections/EventInfo';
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
  const [open, setOpen] = useState<string>('key');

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
        prizes: e.prizes.filter((p) => p.place?.trim() || p.reward?.trim()),
        venue: e.venue || null,
        audience: e.audience,
        registration_open: e.registration_open,
        starts_at: e.starts_at || null,
        ends_at: e.starts_at ? (e.ends_at && e.ends_at >= e.starts_at ? e.ends_at : e.starts_at) : null,
        start_time: e.start_time || null,
        registration_closes: e.registration_closes || null,
        team_min: e.team_min,
        team_max: Math.max(e.team_min, e.team_max),
        participant_levels: e.participant_levels ?? '',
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

      <Block
        title="Key details"
        shown={true}
        hint="Set these once: the facts strip, register form, prize section, edition page, FAQ answers and search results all read from here. In FAQ answers, write {fee}, {fee_rule}, {prize_pool}, {date}, {closes}, {venue}, {team} or {grades} and the current value is filled in."
        {...block('key')}
      >
        <F label="Registration fee per team (NPR, 0 = free)">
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
        <F label="Total prize pool (empty = not shown yet)">
          <input className="field" placeholder="e.g. NPR 75,000" value={d.prizePool ?? ''} onChange={(x) => setD({ prizePool: x.target.value })} />
        </F>
        <F label="Places (e.g. About 80)">
          <input className="field" value={d.places ?? ''} onChange={(x) => setD({ places: x.target.value })} />
        </F>
        <F label="Event date">
          <input className="field" type="date" value={e.starts_at ?? ''} onChange={(x) => setEd({ starts_at: x.target.value || null })} />
        </F>
        <F label="Start time (Nepal time)">
          <input className="field" type="time" value={e.start_time?.slice(0, 5) ?? ''} onChange={(x) => setEd({ start_time: x.target.value || null })} />
        </F>
        <F label="Date note (e.g. 16 Magh 2083)">
          <input className="field" value={d.dateNote ?? ''} onChange={(x) => setD({ dateNote: x.target.value })} />
        </F>
        <F label="Length (e.g. 9 hours)">
          <input className="field" value={d.hours ?? ''} onChange={(x) => setD({ hours: x.target.value })} />
        </F>
        <F label="Registration closes (end of this day, Nepal time)">
          <input
            className="field"
            type="date"
            value={e.registration_closes ? new Date(new Date(e.registration_closes).getTime() + 345 * 60000).toISOString().slice(0, 10) : ''}
            onChange={(x) => setEd({ registration_closes: x.target.value ? new Date(`${x.target.value}T23:59:00+05:45`).toISOString() : null })}
          />
        </F>
        <div className="self-end">
          <Toggle on={!!e.registration_open} onChange={(v) => setEd({ registration_open: v })} title="Registration open" hint="Off hides the form." />
        </div>
        <F label="Venue">
          <input className="field" value={e.venue ?? ''} onChange={(x) => setEd({ venue: x.target.value })} placeholder="Kathmandu (venue to be confirmed)" />
        </F>
        <F label="Who can join (one line)">
          <input className="field" value={e.audience ?? ''} onChange={(x) => setEd({ audience: x.target.value })} />
        </F>
        <F label="Smallest team">
          <input className="field" type="number" min={1} value={e.team_min} onChange={(x) => setEd({ team_min: Math.max(1, +x.target.value) })} />
        </F>
        <F label="Largest team">
          <input className="field" type="number" min={1} value={e.team_max} onChange={(x) => setEd({ team_max: Math.max(1, +x.target.value) })} />
        </F>
        <F label="Grades on the form (comma separated)" wide>
          <input className="field" value={e.participant_levels ?? ''} onChange={(x) => setEd({ participant_levels: x.target.value })} placeholder="Grade 11, Grade 12" />
        </F>
      </Block>

      <Block title="What shows on the home page" shown={true} hint="Untick a section to hide it from the home page (a ticked one still stays hidden while it has no content). Pick each section's background so neighbours contrast: deep forest, forest green, warm ivory, soft sage or orange." {...block('sections')}>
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
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px]">{s.label}</span>
                  {s.hint && <span className="block text-[12px] text-muted">{s.hint}</span>}
                  {!FIXED_TONE.has(s.id) && (
                    <select
                      aria-label={`${s.label} background`}
                      className="mt-2 h-8 w-full rounded-lg border border-line bg-bg px-2 text-[12.5px]"
                      value={({ cream: 'ivory', black: 'forest' } as Record<string, string>)[d.tones?.[s.id] ?? ''] ?? (d.tones?.[s.id] || DEFAULT_TONES[s.id] || 'dark')}
                      onChange={(x) => setD({ tones: { ...(d.tones ?? {}), [s.id]: x.target.value } })}
                    >
                      {TONES.map((t) => (
                        <option key={t.id} value={t.id}>
                          Background: {t.label}
                        </option>
                      ))}
                    </select>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="button" className="btn btn-ghost h-9 px-4 text-[13px]" onClick={() => setD({ hidden: [] })}>
            Show all
          </button>
          <button type="button" className="btn btn-ghost h-9 px-4 text-[13px]" onClick={() => setD({ tones: {} })}>
            Default backgrounds
          </button>
          <span className="self-center text-[12.5px] text-muted">The gallery has its own switch in the Gallery tab.</span>
        </div>
      </Block>

      <p className="rounded-xl border border-accent/30 bg-accent/[0.06] px-4 py-3 text-[13.5px] leading-relaxed">
        <b>Keep numbers in one place.</b> In any text below (and in FAQs) type a token instead of a number, and it follows Key details everywhere. Now:{' '}
        {['fee', 'fee_rule', 'team', 'grades', 'hours', 'hours_word', 'Hours_word', 'date', 'closes', 'venue', 'prize_pool', 'places'].map((k) => (
          <span key={k} className="mr-2 inline-block">
            <code className="text-accent">{`{${k}}`}</code> → {fillTokens(`{${k}}`, e) || '—'}
          </span>
        ))}
      </p>

      <Block title="Name and tagline" shown={true} hint="The facts strip under the top banner shows the date, place, who, length, team size, fee and places." {...block('basics')}>
        {text('fullName', 'Full name (e.g. Nepal Innovation, Research & eXperimentation)', { wide: true })}
        {text('tagline', 'Tagline (also the registration band headline; last word turns orange)', { placeholder: 'From pressure to possibility' })}
        {text('ctaLead', 'Lines under it in the registration band', { area: 2, placeholder: 'Bring your team. Take on a real-world challenge.' })}
        {text('organiser', 'Organised by', { placeholder: 'Blink Buzz Creation' })}
        <p className="text-[13px] text-muted sm:col-span-2">Fee, prize pool, dates, venue and team size are in Key details above. The site name and logo are in the Brand tab.</p>
      </Block>

      <Block title="About and why it matters" shown={has(d.about) || has(d.statFigure)} {...block('about')}>
        {text('about', 'About the event (a blank line starts a new paragraph)', { area: 6 })}
        {text('disclaimer', 'Note under About (e.g. Prayogya is not a mental health service…)', { area: 2 })}
        {text('statFigure', 'Key figure (e.g. 11.6%)')}
        {text('statSource', 'Source of the figure')}
        {text('statText', 'What the figure means', { area: 2 })}
        {text('statCaveat', 'Caveat (e.g. One study in one city, not a national figure)', { wide: true })}
      </Block>

      <Block title="Who can join" shown={!!d.eligibility?.some((x) => has(x.text))} hint="Dark band with the students photo: headline and text on the left, these points in a card on the right." {...block('who')}>
        {text('whoTitle', 'Headline (last word turns orange)', { wide: true, placeholder: 'Your background doesn’t define your potential.' })}
        {text('whoLead', 'Text under the headline (empty = the audience line)', { area: 3, wide: true, placeholder: 'For Grade 11 and 12 students in Nepal.\nNo programming experience is required.' })}
        <F label="Photo beside the headline (wide, students working together)" wide>
          <div className="flex flex-wrap items-center gap-3">
            <input className="field h-11 min-w-0 flex-1" placeholder="Empty = the built-in students photo" value={d.whoImage ?? ''} onChange={(x) => setD({ whoImage: x.target.value })} />
            <label className="btn btn-ghost h-11 cursor-pointer px-4 text-[13px]">
              Upload photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (x) => {
                  const f = x.target.files?.[0];
                  if (!f) return;
                  try {
                    setD({ whoImage: await uploadFile(f, 'site') });
                  } catch (err) {
                    setMsg((err as Error).message);
                  }
                }}
              />
            </label>
          </div>
        </F>
        {lines('eligibility', 'Points in the card on the right (one line each)', 'e.g. Solo applicants can be matched with a team.')}
      </Block>

      <Block title="Skills / challenge cards" shown={!!d.challenges?.some((c) => has(c.name))} hint="What you’ll gain: six equal white cards on sage with one icon family; the icon follows each skill’s name. In the heading, wrap words in *stars* to underline them with the orange thread." {...block('challenges')}>
        {text('challengeTitle', 'Heading (*stars* = orange)', { placeholder: 'More than a competition. A test of *what you can do.*' })}
        {text('challengeTag', 'Small label above the heading (also the menu name)', { placeholder: 'The experience' })}
        {text('challengeLabel', 'Word on each card (Skill → “Skill 01”)', { placeholder: 'Skill' })}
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
              + Add card
            </button>
          </div>
        </F>
      </Block>

      <Block title="Event experience photos" shown={!!d.moments?.some((m) => has(m.image))} hint="A forest-green photo collage with short captions (research, building, mentors, presenting). It stays hidden until you add at least one real photo. Use real event or student photos only." {...block('moments')}>
        {text('momentsTag', 'Small label', { placeholder: 'The day itself' })}
        {text('momentsTitle', 'Heading', { placeholder: 'Research. Build. Test. Present.' })}
        <F label="Photos (up to 4; the first is shown largest)" wide>
          <div className="space-y-2">
            {(d.moments ?? []).map((m, i) => {
              const upd = (p: Partial<typeof m>) => setD({ moments: (d.moments ?? []).map((x, j) => (j === i ? { ...x, ...p } : x)) });
              return (
                <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1.4fr_1.2fr_auto_auto]">
                  <input className="field h-11" placeholder="Caption title, e.g. Research" aria-label="Caption title" value={m.title} onChange={(x) => upd({ title: x.target.value })} />
                  <input className="field h-11" placeholder="One short line" aria-label="Caption line" value={m.text} onChange={(x) => upd({ text: x.target.value })} />
                  <input className="field h-11" placeholder="Photo URL (or upload)" aria-label="Photo URL" value={m.image} onChange={(x) => upd({ image: x.target.value })} />
                  <label className="btn btn-ghost h-11 cursor-pointer px-4 text-[13px]">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (x) => {
                        const f = x.target.files?.[0];
                        if (!f) return;
                        try {
                          upd({ image: await uploadFile(f, 'site') });
                        } catch (err) {
                          setMsg((err as Error).message);
                        }
                      }}
                    />
                  </label>
                  <button type="button" className="btn btn-ghost h-11 px-4 text-[13px]" onClick={() => setD({ moments: (d.moments ?? []).filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </div>
              );
            })}
            {(d.moments ?? []).length < 4 && (
              <button type="button" className="text-[14px] text-accent hover:underline" onClick={() => setD({ moments: [...(d.moments ?? []), { title: '', text: '', image: '' }] })}>
                + Add photo
              </button>
            )}
          </div>
        </F>
      </Block>

      <Block title="How it works" shown={true} hint="Empty steps = Register, Get confirmed, Build, Showcase. The icon follows each step's name." {...block('steps')}>
        {text('howTitle', 'Headline (empty = “From sign-up to stage in four steps.”)', { wide: true })}
        {text('howLead', 'Line under it', { wide: true, placeholder: 'A simple journey. A big opportunity.' })}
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

      <Block title="Prizes" shown={!!d.prizeItems?.some((x) => has(x.text)) || e.prizes.some((p) => has(p.reward)) || has(d.prizePool)} {...block('prizes')}>
        <F label="Prizes by place (shown as a podium: the first three rows are 1st, 2nd, 3rd)" wide>
          <div className="space-y-2">
            {e.prizes.map((p, i) => {
              const upd = (q: Partial<typeof p>) => setEd({ prizes: e.prizes.map((x, j) => (j === i ? { ...x, ...q } : x)) });
              const move = (dir: number) => {
                const a = [...e.prizes];
                const j = i + dir;
                if (j < 0 || j >= a.length) return;
                [a[i], a[j]] = [a[j], a[i]];
                setEd({ prizes: a });
              };
              return (
                <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_1.3fr_auto]">
                  <input className="field h-11" placeholder="Place, e.g. First prize" aria-label="Place" value={p.place} onChange={(x) => upd({ place: x.target.value })} />
                  <input className="field h-11" placeholder="Reward, e.g. NPR 40,000" aria-label="Reward" value={p.reward} onChange={(x) => upd({ reward: x.target.value })} />
                  <input className="field h-11" placeholder="Extra (optional), e.g. + trophy and medals" aria-label="Extra" value={p.note ?? ''} onChange={(x) => upd({ note: x.target.value })} />
                  <div className="flex gap-1">
                    <button type="button" className="btn btn-ghost h-11 px-3 text-[13px]" onClick={() => move(-1)} aria-label="Move up">
                      ↑
                    </button>
                    <button type="button" className="btn btn-ghost h-11 px-3 text-[13px]" onClick={() => move(1)} aria-label="Move down">
                      ↓
                    </button>
                    <button type="button" className="btn btn-ghost h-11 px-3 text-[13px]" onClick={() => setEd({ prizes: e.prizes.filter((_, j) => j !== i) })}>
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2">
              {['First prize', 'Second prize', 'Third prize', 'Best innovation', 'Best presentation'].map((name) => (
                <button
                  key={name}
                  type="button"
                  disabled={e.prizes.some((p) => p.place === name)}
                  className="btn btn-ghost h-9 px-3 text-[13px] disabled:opacity-40"
                  onClick={() => setEd({ prizes: [...e.prizes, { place: name, reward: '' }] })}
                >
                  + {name}
                </button>
              ))}
              <button type="button" className="btn btn-ghost h-9 px-3 text-[13px]" onClick={() => setEd({ prizes: [...e.prizes, { place: '', reward: '' }] })}>
                + Other
              </button>
            </div>
            <span className="block text-[12.5px] text-muted">A prize shows on the site once it has a reward. The same list shows on the edition page.</span>
          </div>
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
