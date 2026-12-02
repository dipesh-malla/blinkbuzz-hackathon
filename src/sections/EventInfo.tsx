import type { ReactNode } from 'react';
import { Section } from '../components/ui';
import TrackViz from '../components/TrackViz';
import { useSite } from '../lib/store';
import { feeLabel, feePolicyText, formatDate, teamLabel } from '../lib/data';
import { scrollToId } from '../hooks/useSmoothScroll';
import type { EditionDetails, TrackVisual } from '../lib/types';

/**
 * Event-page sections for the current edition. Every block reads Admin → Event page,
 * stays hidden until it has content, and can be switched off there.
 */
function useDetails(): EditionDetails {
  const { current } = useSite();
  return current?.details ?? {};
}
const has = (s?: string) => !!s && s.trim().length > 0;
const list = <T,>(a?: T[], key?: keyof T) => (a ?? []).filter((x) => (key ? has(String(x[key] ?? '')) : true));

/* ── icons ─────────────────────────────────────────────────────────── */
const P: Record<string, ReactNode> = {
  calendar: <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />,
  pin: <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  cap: <path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />,
  clock: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" />,
  users: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7.5M18 15c2.5.6 4 2.5 4 6" />,
  ticket: <path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3zM14 6v12" />,
  seat: <path d="M6 4v9h12V4M4 13h16v3H4zM6 16v4M18 16v4" />,
  code: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
  shuffle: <path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3" />,
  userplus: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6" />,
  clipboard: <path d="M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12l2 2 4-4" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4" />,
  aid: <path d="M4 7h16v13H4zM9 7V4h6v3M12 10v7M8.5 13.5h7" />,
  door: <path d="M5 21V4h10v17M15 6h4v15M11 12h1M3 21h18" />,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  pen: <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3M4 20h16" />,
  camera: <path d="M4 8h3l2-3h6l2 3h3v12H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 13v4M8 21h8M9.5 17h5" />,
  medal: <path d="M8 3l4 6 4-6M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 12.5l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 14.8l2-.3z" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  cert: <path d="M4 4h16v12H4zM8 8h8M8 11h5M15 16l-1 5 2.5-1.5L19 21l-1-5" />,
  cash: <path d="M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10v4M18 10v4" />,
  mail: <path d="M3 6h18v12H3zM3 7l9 6 9-6" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  building: <path d="M4 21V5l8-2v18M12 8h8v13M8 8h.01M8 12h.01M8 16h.01M16 12h.01M16 16h.01M2 21h20" />,
  check: <path d="M5 12l4 4 10-10" />,
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" />,
  handshake: <path d="M2 11l4-4 4 2 3-2 4 1 5 3M2 11l5 5 2-1 2 2 2-1 2 2 4-4M10 9l3 3" />,
  mic: <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M8 21h8" />,
};
export function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {P[name] ?? P.spark}
    </svg>
  );
}

/** Picks an icon from the words in a line, so admin-written lines get a fitting picture. */
function iconFor(text: string, fallback = 'check') {
  const t = text.toLowerCase();
  const rules: [RegExp, string][] = [
    [/first aid|safeguard|medical/, 'aid'],
    [/sign-in|sign in|sign-out|check-in/, 'door'],
    [/quiet|rest|calm/, 'moon'],
    [/consent|guardian|parent/, 'pen'],
    [/photo|camera|media/, 'camera'],
    [/programm|coding|code|technical/, 'code'],
    [/alone|solo|match/, 'userplus'],
    [/mix|stream|across/, 'shuffle'],
    [/selection|application|test/, 'clipboard'],
    [/grade|student|school|college|\+2/, 'cap'],
    [/team|member/, 'users'],
    [/trophy|trophies/, 'trophy'],
    [/medal/, 'medal'],
    [/cash|money|npr/, 'cash'],
    [/certificate/, 'cert'],
    [/scholarship|learning/, 'cap'],
    [/award|special|innovation/, 'star'],
    [/winner|pick|judg|score/, 'trophy'],
    [/pitch|stage|remark|present/, 'mic'],
    [/safe|secure/, 'shield'],
  ];
  return rules.find(([r]) => r.test(t))?.[1] ?? fallback;
}

function Head({ title, muted, lead }: { title: ReactNode; muted?: string; lead?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
      <h2 data-reveal className="h-section lg:col-span-7">
        {title} {muted && <span className="text-muted">{muted}</span>}
      </h2>
      {lead && (
        <div data-reveal className="lead lg:col-span-5 lg:justify-self-end">
          {lead}
        </div>
      )}
    </div>
  );
}

function IconCard({ icon, text, i, sub }: { icon: string; text: string; i: number; sub?: string }) {
  return (
    <li data-reveal={i % 4} className="glass card-lift group relative flex flex-col overflow-hidden rounded-[calc(22px*var(--rk))] p-6">
      <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-20" aria-hidden />
      <span className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-bg/60 text-accent transition-colors group-hover:border-accent/60">
        <Icon name={icon} />
      </span>
      <p className="mt-5 text-[16.5px] font-medium leading-snug tracking-[-0.01em]">{text}</p>
      {sub && <p className="mt-1.5 text-[14px] text-muted">{sub}</p>}
    </li>
  );
}

const cols = (n: number) => ['', 'lg:grid-cols-1', 'lg:grid-cols-2', 'lg:grid-cols-3', 'lg:grid-cols-4', 'lg:grid-cols-5', 'lg:grid-cols-3'][Math.min(n, 6)];
const daysTo = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);

/* ── sections ──────────────────────────────────────────────────────── */

/** The facts strip under the hero: date, place, who, length, team size, fee, places. */
export function FactsStrip() {
  const { current: e } = useSite();
  const d = useDetails();
  if (!e) return null;
  const levels = (e.participant_levels ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const who = levels.length ? `${levels[0]}${levels.length > 1 ? ` – ${levels.at(-1)!.replace(/^grade\s*/i, '')}` : ''}` : e.audience;
  const facts: [string, string, string, string?][] = [
    ['calendar', 'Date', e.starts_at ? formatDate(e.starts_at) : 'To be announced', d.dateNote],
    ['pin', 'Where', e.venue ?? 'To be announced'],
    ['cap', 'Who', who],
    ...(has(d.hours) ? ([['clock', 'Length', d.hours!]] as [string, string, string][]) : []),
    ['users', 'Team', teamLabel(e.team_min, e.team_max)],
    ['ticket', 'Entry', e.fee_npr > 0 ? `${feeLabel(e.fee_npr)} / team` : 'Free', e.fee_npr > 0 && (e.fee_policy ?? 'after_selection') === 'after_selection' ? 'paid after selection' : undefined],
    ...(has(d.prizePool) ? ([['trophy', 'Prize pool', d.prizePool!]] as [string, string, string][]) : []),
    ...(has(d.places) ? ([['seat', 'Places', d.places!]] as [string, string, string][]) : []),
  ];
  return (
    <section id="facts" className="relative z-[2] -mt-6 pb-4">
      <div className="wrap">
        <dl className={`glass grid grid-cols-2 overflow-hidden rounded-[calc(24px*var(--rk))] sm:grid-cols-3 ${facts.length >= 8 ? 'lg:grid-cols-4' : facts.length === 7 ? 'lg:grid-cols-7' : 'lg:grid-cols-6'}`}>
          {facts.map(([icon, k, v, sub]) => (
            <div key={k} className={`border-b border-r border-line px-5 py-4 ${facts.length >= 8 ? 'lg:[&:nth-child(4n)]:border-r-0 lg:[&:nth-last-child(-n+4)]:border-b-0' : 'lg:border-b-0 lg:last:border-r-0'}`}>
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                <Icon name={icon} size={14} className="text-accent" />
                {k}
              </dt>
              <dd className="mt-1.5 text-[15.5px] font-medium leading-snug">{v}</dd>
              {sub && <dd className="mt-0.5 text-[12.5px] text-muted">{sub}</dd>}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** A ring that fills to the figure when it is a percentage. */
function Ring({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90" aria-hidden>
      <circle cx="60" cy="60" r={r} fill="none" stroke="color-mix(in oklab, var(--ink) 12%, transparent)" strokeWidth="9" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ringg)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(Math.min(value, 100) / 100) * c} ${c}`} />
      <defs>
        <linearGradient id="ringg" x1="0" x2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent2)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** About + why it matters. */
export function About() {
  const { brand } = useSite();
  const d = useDetails();
  if (!has(d.about) && !has(d.statFigure)) return null;
  const pct = parseFloat((d.statFigure ?? '').replace(',', '.'));
  return (
    <Section id="about" tag={`About ${brand}`}>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {has(d.fullName) && (
            <p data-reveal className="flex flex-wrap items-center gap-2 font-mono text-[12px] uppercase tracking-[0.1em]">
              {brand.split('').map((ch, i) => (
                <span key={i} className="grid h-7 w-7 place-items-center rounded-md border border-accent/50 bg-accent/10 text-accent">
                  {ch}
                </span>
              ))}
              <span className="ml-1 text-muted">{d.fullName}</span>
            </p>
          )}
          <h2 data-reveal className="h-section mt-6">
            {has(d.tagline) ? (
              <>
                {d.tagline!.split(' ').slice(0, -1).join(' ')} <span className="grad-text">{d.tagline!.split(' ').at(-1)}</span>
              </>
            ) : (
              'Why we run it.'
            )}
          </h2>
          {has(d.about) &&
            d.about!.split(/\n{2,}/).map((p, i) => (
              <p key={i} data-reveal className={`mt-6 max-w-[60ch] ${i === 0 ? 'text-[19px] leading-relaxed text-ink/90' : 'lead'}`}>
                {p}
              </p>
            ))}
          {has(d.disclaimer) && (
            <p data-reveal className="mt-8 flex max-w-[60ch] items-start gap-3 rounded-2xl border border-accent/30 bg-accent/[0.06] p-4 text-[14.5px] text-ink/85">
              <Icon name="shield" className="mt-0.5 shrink-0 text-accent" />
              {d.disclaimer}
            </p>
          )}
        </div>
        {has(d.statFigure) && (
          <aside data-reveal className="glass relative flex flex-col justify-between overflow-hidden rounded-[calc(28px*var(--rk))] p-7 md:p-9 lg:col-span-5">
            <span className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent opacity-15 blur-3xl" aria-hidden />
            <p className="tag">Why it matters</p>
            <div className="mt-8 flex items-center gap-6">
              {d.statFigure!.includes('%') && !Number.isNaN(pct) && <Ring value={pct} />}
              <p className="grad-text text-[clamp(56px,6.5vw,96px)] font-semibold leading-none tracking-[-0.04em]">{d.statFigure}</p>
            </div>
            <p className="mt-6 text-[17px] leading-relaxed text-ink/85">{d.statText}</p>
            <div className="mt-8 border-t border-line pt-4 text-[13px] text-muted">
              {has(d.statSource) && <p>Source: {d.statSource}</p>}
              {has(d.statCaveat) && <p className="mt-1">{d.statCaveat}</p>}
            </div>
          </aside>
        )}
      </div>
    </Section>
  );
}

export function WhoCanJoin() {
  const { current: e } = useSite();
  const d = useDetails();
  const items = list(d.eligibility, 'text').map((x) => x.text);
  if (!e || !items.length) return null;
  return (
    <Section id="who" tag="Who can join">
      <Head title={e.audience} />
      <ul className={`head-gap grid grid-cols-1 gap-3 sm:grid-cols-2 ${cols(items.length)}`}>
        {items.map((t, i) => (
          <IconCard key={i} i={i} icon={iconFor(t)} text={t} />
        ))}
      </ul>
    </Section>
  );
}

/** The problems teams choose from (Admin → Event page → Challenge areas). */
export function Challenges() {
  const d = useDetails();
  const items = list(d.challenges, 'name');
  if (!items.length) return null;
  return (
    <Section id="challenges" tag={has(d.challengeTag) ? d.challengeTag : 'Challenge areas'}>
      <Head title={has(d.challengeTitle) ? d.challengeTitle! : `${items.length} challenge areas.`} lead={d.challengeIntro} />
      <div className="head-gap grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {items.map((c, i) => {
          const color = c.color || 'var(--accent)';
          const span = items.length === 5 ? (i < 2 ? 'lg:col-span-3' : 'lg:col-span-2') : items.length % 3 === 0 ? 'lg:col-span-2' : 'lg:col-span-3';
          return (
            <article
              key={i}
              data-reveal={i % 3}
              className={`glass card-lift group relative flex min-h-[260px] flex-col overflow-hidden rounded-[calc(26px*var(--rk))] p-6 md:p-7 ${span} ${items.length % 2 === 1 && i === items.length - 1 ? 'sm:col-span-2' : ''}`}
            >
              <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl transition-opacity duration-500 group-hover:opacity-45" style={{ background: color }} aria-hidden />
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">{has(d.challengeLabel) ? d.challengeLabel : 'Challenge'} {String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-2 text-[clamp(24px,2.2vw,30px)] font-medium leading-tight tracking-[-0.03em]" style={{ color, textShadow: `0 0 30px ${color}55` }}>
                {c.name}
              </h3>
              {has(c.text) && <p className="relative mt-3 max-w-[38ch] text-[15.5px] text-muted">{c.text}</p>}
              <div className="relative mt-auto h-[110px] pt-5">
                <TrackViz visual={(c.visual || 'idea') as TrackVisual} color={color} />
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}

/** Key dates from the edition timeline, with the next one highlighted. */
export function KeyDates() {
  const { current: e } = useSite();
  const items = (e?.timeline ?? []).filter((t) => has(t.label));
  if (!items.length) return null;
  const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}/.test(s);
  const next = items.findIndex((t) => isDate(t.date) && daysTo(t.date) >= 0);
  return (
    <Section id="dates" tag="Key dates">
      <Head title="Mark the" muted="calendar." lead={next >= 0 ? `Next: ${items[next].label.replace(/\s*\(.*\)$/, '')}, ${daysTo(items[next].date) === 0 ? 'today' : `in ${daysTo(items[next].date)} days`}.` : undefined} />
      <ol className="head-gap relative grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5 xl:gap-0">
        <span className="pointer-events-none absolute left-0 right-0 top-[27px] hidden h-px bg-[linear-gradient(90deg,var(--accent),var(--accent2),transparent)] xl:block" aria-hidden />
        {items.map((t, i) => {
          const past = isDate(t.date) && daysTo(t.date) < 0;
          const m = t.label.match(/^(.*?)\s*\((.*)\)$/);
          return (
            <li key={i} data-reveal={i % 4} className="relative xl:pr-4">
              <span
                className={`relative z-[1] mb-5 hidden h-3.5 w-3.5 rounded-full border-2 xl:ml-5 xl:mt-5 xl:block ${i === next ? 'border-accent bg-accent shadow-[0_0_0_6px_color-mix(in_oklab,var(--accent)_25%,transparent)]' : past ? 'border-line bg-line' : 'border-accent bg-bg'}`}
                aria-hidden
              />
              <div className={`glass h-full rounded-[calc(22px*var(--rk))] p-5 ${i === next ? 'ring-1 ring-accent/60' : ''} ${past ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent">{String(i + 1).padStart(2, '0')}</span>
                  {i === next && <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] uppercase text-accent-ink">Next</span>}
                  {past && <span className="font-mono text-[10px] uppercase text-muted">Done</span>}
                </div>
                <p className="mt-3 text-[20px] font-medium tracking-[-0.015em]">{isDate(t.date) ? formatDate(t.date) : t.date}</p>
                <p className="mt-1.5 text-[14.5px] text-ink/80">{m ? m[1] : t.label}</p>
                {m && <p className="mt-0.5 text-[12.5px] text-muted">{m[2]}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

export function Schedule() {
  const d = useDetails();
  const rows = list(d.schedule, 'session');
  if (!rows.length) return null;
  return (
    <Section id="schedule" tag="Event day">
      <Head title="The day," muted="hour by hour." lead={d.scheduleNote} />
      <ol className="glass head-gap relative overflow-hidden rounded-[calc(26px*var(--rk))] py-2">
        <span className="pointer-events-none absolute bottom-6 left-[38px] top-6 w-px bg-[linear-gradient(180deg,var(--accent),var(--accent2))] opacity-50 md:left-[54px]" aria-hidden />
        {rows.map((r, i) => {
          const [main, extra] = r.session.split(/:\s(.+)/);
          return (
            <li key={i} data-reveal={i % 3} className="relative grid grid-cols-[56px_1fr] items-start gap-4 px-5 py-4 md:grid-cols-[72px_1fr_120px] md:px-8">
              <span className="relative z-[1] mt-0.5 rounded-md bg-bg px-1 font-mono text-[14px] text-accent">{r.time}</span>
              <span>
                <span className="text-[16px] font-medium">{main}</span>
                {extra && <span className="mt-0.5 block text-[14px] text-muted">{extra}</span>}
                <span className="mt-0.5 block text-[13px] text-muted md:hidden">{r.length}</span>
              </span>
              <span className="hidden justify-self-end rounded-full border border-line px-3 py-1 font-mono text-[12px] text-muted md:block">{r.length}</span>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/** Donut of the judging weights. */
function Donut({ rows }: { rows: { name: string; w: number }[] }) {
  const total = rows.reduce((s, r) => s + r.w, 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  let at = 0;
  const tones = ['var(--accent)', 'var(--accent2)', 'color-mix(in oklab, var(--accent) 55%, var(--ink))', 'color-mix(in oklab, var(--accent2) 55%, var(--ink))', 'color-mix(in oklab, var(--accent) 50%, var(--accent2))', 'var(--muted)'];
  return (
    <svg viewBox="0 0 180 180" className="mx-auto h-56 w-56 -rotate-90" aria-hidden>
      {rows.map((x, i) => {
        const len = (x.w / total) * c;
        const el = <circle key={i} cx="90" cy="90" r={r} fill="none" stroke={tones[i % tones.length]} strokeWidth="22" strokeDasharray={`${Math.max(len - 3, 0)} ${c}`} strokeDashoffset={-at} />;
        at += len;
        return el;
      })}
    </svg>
  );
}

export function Judging() {
  const d = useDetails();
  const rows = list(d.judging, 'name').map((r) => ({ name: r.name, w: parseFloat(r.weight) || 0, weight: r.weight }));
  if (!rows.length) return null;
  const max = Math.max(...rows.map((x) => x.w), 1);
  const tones = ['var(--accent)', 'var(--accent2)', 'color-mix(in oklab, var(--accent) 55%, var(--ink))', 'color-mix(in oklab, var(--accent2) 55%, var(--ink))', 'color-mix(in oklab, var(--accent) 50%, var(--accent2))', 'var(--muted)'];
  return (
    <Section id="judging" tag="Judging">
      <Head
        title="How teams"
        muted="are scored."
        lead={
          has(d.judgingNote) ? (
            <span className="flex items-start gap-3">
              <Icon name="shield" className="mt-1 shrink-0 text-accent" />
              {d.judgingNote}
            </span>
          ) : undefined
        }
      />
      <div className="glass head-gap grid grid-cols-1 items-center gap-8 rounded-[calc(26px*var(--rk))] p-6 md:p-9 lg:grid-cols-12">
        <div data-reveal className="relative lg:col-span-4">
          <Donut rows={rows} />
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-[34px] font-semibold tracking-[-0.03em]">{rows.length}</p>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">criteria</p>
            </div>
          </div>
        </div>
        <ul className="space-y-5 lg:col-span-8">
          {rows.map((r, i) => (
            <li key={i} data-reveal={i % 3}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="flex items-center gap-3 text-[16.5px]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: tones[i % tones.length] }} aria-hidden />
                  {r.name}
                </span>
                <span className="font-mono text-[18px] text-ink">{r.weight}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line/60">
                <div className="h-full rounded-full" style={{ width: `${(r.w / max) * 100}%`, background: tones[i % tones.length] }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/** 1st/2nd/3rd as a podium (2nd · 1st · 3rd), any other prizes as smaller cards after it. */
function Podium({ ranked }: { ranked: { place: string; reward: string; note?: string }[] }) {
  const top = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const order = top.length === 3 ? [1, 0, 2] : top.map((_, i) => i);
  const height = ['md:min-h-[300px]', 'md:min-h-[250px]', 'md:min-h-[220px]'];
  return (
    <>
      <div className={`head-gap grid grid-cols-1 items-end gap-3 ${top.length === 1 ? 'md:grid-cols-1' : top.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {order.map((k) => {
          const p = top[k];
          return (
            <div
              key={k}
              data-reveal={k}
              className={`glass relative flex flex-col justify-end overflow-hidden rounded-[calc(24px*var(--rk))] p-7 ${height[k]} ${k === 0 ? 'ring-1 ring-accent/70 max-md:order-first' : ''}`}
            >
              <span className={`pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl ${k === 0 ? 'bg-accent opacity-30' : 'bg-accent2 opacity-15'}`} aria-hidden />
              <span className={`relative grid h-14 w-14 place-items-center rounded-2xl border ${k === 0 ? 'border-accent/60 bg-accent/15 text-accent' : 'border-line bg-bg/60 text-ink/80'}`}>
                <Icon name={k === 0 ? 'trophy' : 'medal'} size={26} />
              </span>
              <p className="relative mt-6 font-mono text-[12px] uppercase tracking-[0.1em] text-muted">{p.place}</p>
              <p className={`relative mt-1 font-semibold tracking-[-0.03em] ${k === 0 ? 'grad-text text-[clamp(36px,3.6vw,52px)]' : 'text-[clamp(28px,2.6vw,38px)]'}`}>{p.reward}</p>
              {p.note?.trim() && <p className="relative mt-2 text-[14px] text-muted">{p.note}</p>}
            </div>
          );
        })}
      </div>
      {rest.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rest.map((p, i) => (
            <div key={i} data-reveal={i % 4} className="glass rounded-[calc(22px*var(--rk))] p-5">
              <Icon name="star" className="text-accent" />
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{p.place}</p>
              <p className="mt-1 text-[22px] font-medium tracking-[-0.02em]">{p.reward}</p>
              {p.note?.trim() && <p className="mt-1 text-[13.5px] text-muted">{p.note}</p>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function Prizes() {
  const { current: e } = useSite();
  const d = useDetails();
  const items = list(d.prizeItems, 'text').map((x) => x.text);
  const ranked = (e?.prizes ?? []).filter((p) => has(p.place) && has(p.reward));
  const pool = d.prizePool?.trim();
  if (!items.length && !ranked.length && !pool) return null;
  return (
    <Section id="prizes" tag="Prizes">
      <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 data-reveal className="h-section">
            What teams <span className="text-muted">take home.</span>
          </h2>
          {d.prizeNote && (
            <p data-reveal className="lead mt-5 max-w-[52ch]">
              {d.prizeNote}
            </p>
          )}
        </div>
        {pool && (
          <div data-reveal className="glass relative overflow-hidden rounded-[calc(24px*var(--rk))] p-6 lg:col-span-5">
            <span className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent opacity-25 blur-3xl" aria-hidden />
            <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
              <Icon name="cash" size={16} className="text-accent" />
              Total prize pool
            </p>
            <p className="grad-text mt-2 text-[clamp(40px,4.4vw,64px)] font-semibold leading-none tracking-[-0.04em]">{pool}</p>
          </div>
        )}
      </div>
      {ranked.length > 0 && <Podium ranked={ranked} />}
      {items.length > 0 && (
        <ul className={`${ranked.length ? 'mt-3' : 'head-gap'} grid grid-cols-1 gap-3 sm:grid-cols-2 ${cols(items.length)}`}>
          {items.map((t, i) => (
            <IconCard key={i} i={i} icon={iconFor(t, 'star')} text={t} />
          ))}
        </ul>
      )}
    </Section>
  );
}

export function Safety() {
  const d = useDetails();
  const items = list(d.safety, 'text').map((x) => x.text);
  if (!items.length) return null;
  return (
    <Section id="safety" tag="Safety">
      <Head title="For parents" muted="and schools." lead="How we look after every student on the day, from sign-in to sign-out." />
      <ul className={`head-gap grid grid-cols-1 gap-3 sm:grid-cols-2 ${cols(items.length)}`}>
        {items.map((t, i) => (
          <IconCard key={i} i={i} icon={iconFor(t, 'shield')} text={t} />
        ))}
      </ul>
    </Section>
  );
}

/** A full-width call to register, with the days left. */
export function RegisterBand() {
  const { current: e } = useSite();
  const d = useDetails();
  if (!e?.registration_open) return null;
  const left = e.registration_closes ? daysTo(e.registration_closes) : null;
  return (
    <section id="cta" className="relative py-[calc(var(--section-y)*0.6)]">
      <div className="wrap">
        <div data-reveal className="relative overflow-hidden rounded-[calc(30px*var(--rk))] border border-accent/40 bg-[radial-gradient(120%_140%_at_0%_0%,color-mix(in_oklab,var(--accent)_28%,transparent),transparent_60%),radial-gradient(100%_120%_at_100%_100%,color-mix(in_oklab,var(--accent2)_22%,transparent),transparent_60%)] p-8 md:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="tag">Registration open</p>
              <h2 className="h-section mt-4">
                {has(d.tagline) ? d.tagline : 'Build something that matters.'}
                <span className="text-muted">.</span>
              </h2>
              <p className="mt-4 max-w-[60ch] text-[16.5px] text-ink/80">
                {teamLabel(e.team_min, e.team_max)} per team. {feePolicyText(e.fee_npr, e.fee_policy)}
                {e.registration_closes ? ` Applications close ${formatDate(e.registration_closes)}.` : ''}
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
              {left !== null && left >= 0 && (
                <p className="text-right">
                  <span className="grad-text text-[64px] font-semibold leading-none tracking-[-0.04em]">{left}</span>
                  <span className="ml-2 font-mono text-[12px] uppercase tracking-[0.08em] text-muted">days left to apply</span>
                </p>
              )}
              <button className="btn btn-primary h-[52px] px-7" onClick={() => scrollToId('register')}>
                Register your team
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PartnerWithUs() {
  const { sponsorEmail, brand } = useSite();
  const d = useDetails();
  const pk = list(d.packages, 'name');
  const rules = list(d.sponsorRules, 'text').map((x) => x.text);
  if (!pk.length && !has(d.inKind)) return null;
  return (
    <Section id="partner" tag="Partner with us">
      <Head
        title="Back the"
        muted="next generation."
        lead={
          <>
            Support {brand} as a sponsor or in-kind partner. Write to{' '}
            <a className="link-draw text-ink" href={`mailto:${sponsorEmail}?subject=${encodeURIComponent(`${brand} partnership`)}`}>
              {sponsorEmail}
            </a>
            .
          </>
        }
      />
      {pk.length > 0 && (
        <div className="head-gap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pk.map((p, i) => (
            <div key={i} data-reveal={i % 3} className={`glass card-lift group relative flex flex-col overflow-hidden rounded-[calc(22px*var(--rk))] p-6 ${i === 0 ? 'ring-1 ring-accent/60' : ''}`}>
              <span className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-accent opacity-0 blur-3xl transition-opacity group-hover:opacity-20" aria-hidden />
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-bg/60 text-accent">
                    <Icon name={i === 0 ? 'trophy' : i === 1 ? 'mic' : i < 3 ? 'star' : i < 5 ? 'medal' : 'handshake'} size={18} />
                  </span>
                  <span className="text-[18px] font-medium">{p.name}</span>
                </span>
                {has(p.slots) && (
                  <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] text-muted">
                    {p.slots} {p.slots === '1' ? 'slot' : 'slots'}
                  </span>
                )}
              </div>
              <p className="mt-7 text-[28px] font-medium tracking-[-0.02em] text-accent">{p.price}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(has(d.inKind) || rules.length > 0) && (
          <div data-reveal className="rounded-[calc(22px*var(--rk))] border border-line p-6">
            {has(d.inKind) && (
              <p className="flex items-start gap-3 text-[15.5px] text-ink/85">
                <Icon name="handshake" className="mt-0.5 shrink-0 text-accent" />
                {d.inKind}
              </p>
            )}
            {rules.length > 0 && (
              <div className={has(d.inKind) ? 'mt-5 border-t border-line pt-5' : ''}>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">Sponsor rules</p>
                <ul className="space-y-2.5">
                  {rules.map((t, i) => (
                    <li key={i} className="flex items-start gap-3 text-[15px] text-ink/85">
                      <Icon name={iconFor(t)} size={18} className="mt-0.5 shrink-0 text-accent" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <div data-reveal className="flex flex-col justify-between gap-5 rounded-[calc(22px*var(--rk))] border border-line p-6">
          <div>
            <p className="text-[19px] font-medium">Interested in partnering?</p>
            <p className="mt-2 text-[15px] text-muted">
              {has(d.proposalUrl) ? 'Read the full proposal, or send us your details and we’ll get back to you.' : 'Send us your details and we’ll send you the full sponsorship proposal.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {has(d.proposalUrl) && (
              <a className="btn btn-primary" href={d.proposalUrl} target="_blank" rel="noopener">
                Download the proposal
              </a>
            )}
            <button
              className={`btn ${has(d.proposalUrl) ? 'btn-ghost' : 'btn-primary'}`}
              onClick={() => {
                scrollToId('sponsors');
                window.dispatchEvent(new Event('open-partner-form'));
              }}
            >
              Request a partnership
            </button>
          </div>
        </div>
      </div>
    </Section>
  );
}

export function Contact() {
  const { contactEmail, brand } = useSite();
  const d = useDetails();
  const people = list(d.contacts, 'name');
  if (!contactEmail && !people.length) return null;
  const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`;
  const card = 'glass card-lift group flex items-center gap-4 rounded-[calc(22px*var(--rk))] p-6';
  const badge = 'grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-line bg-bg/60 text-accent transition-colors group-hover:border-accent/60';
  return (
    <Section id="contact" tag="Contact">
      <Head title="Talk to" muted="the team." lead={has(d.organiser) ? `${brand} is organised by ${d.organiser}. Schools, parents and partners are welcome to call.` : undefined} />
      <div className="head-gap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {contactEmail && (
          <a data-reveal href={`mailto:${contactEmail}`} className={card}>
            <span className={badge}>
              <Icon name="mail" />
            </span>
            <span className="min-w-0">
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-muted">Email</span>
              <span className="mt-1 block break-all text-[17px] font-medium">{contactEmail}</span>
            </span>
          </a>
        )}
        {people.map((p, i) => (
          <a key={i} data-reveal={(i + 1) % 3} href={tel(p.phone)} className={card}>
            <span className={badge}>
              <Icon name="phone" />
            </span>
            <span>
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{p.name}</span>
              <span className="mt-1 block text-[17px] font-medium">{p.phone}</span>
            </span>
          </a>
        ))}
      </div>
    </Section>
  );
}

/* ── which sections the home page shows ────────────────────────────── */
export const HOME_SECTIONS: { id: string; label: string; hint?: string }[] = [
  { id: 'facts', label: 'Facts strip', hint: 'date, place, fee… under the banner' },
  { id: 'about', label: 'About & why it matters' },
  { id: 'challenges', label: 'Challenge / skills cards' },
  { id: 'who', label: 'Who can join' },
  { id: 'tracks', label: 'Tracks (AI, FinTech…)', hint: 'the cards; the 3D brain in the banner always shows them' },
  { id: 'how', label: 'How it works' },
  { id: 'dates', label: 'Key dates' },
  { id: 'schedule', label: 'Event-day schedule' },
  { id: 'judging', label: 'Judging' },
  { id: 'prizes', label: 'Prizes' },
  { id: 'safety', label: 'Safety' },
  { id: 'cta', label: 'Register banner', hint: 'with days left to apply' },
  { id: 'orbit', label: 'Editions (planets)' },
  { id: 'showcase', label: 'Winning projects' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'partner', label: 'Partner with us' },
  { id: 'register', label: 'Registration form' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contact', label: 'Contact' },
];
export function useShown() {
  const { current } = useSite();
  const hidden = current?.details?.hidden ?? [];
  return (id: string) => !hidden.includes(id);
}
