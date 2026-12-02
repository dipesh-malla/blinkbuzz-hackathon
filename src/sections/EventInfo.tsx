import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Section } from '../components/ui';
import { useSite } from '../lib/store';
import { feeLabel, feePolicyText, filledDetails, formatDate, teamLabel } from '../lib/data';
import { scrollToId } from '../hooks/useSmoothScroll';
import Experience from './Experience';
import type { EditionDetails } from '../lib/types';

/**
 * Event-page sections for the current edition. Every block reads Admin → Event page,
 * stays hidden until it has content, and can be switched off there.
 */
function useDetails(): EditionDetails {
  const { current } = useSite();
  return filledDetails(current);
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
  rocket: <path d="M5 19c1-4 3-6 6-7M14 4c3 0 6 3 6 6-3 0-4 2-6 4l-4-4c2-2 4-3 4-6zM14.5 9.5h.01M6 14l4 4-4 1z" />,
  gear: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15.1a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.2V4a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />,
  screen: <path d="M3 4h18v12H3zM8 20h8M12 16v4M7 12l3-3 3 2 4-4" />,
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
    [/consent|guardian|parent/, 'shield'],
    [/photo|camera|media/, 'camera'],
    [/programm|coding|code|technical/, 'code'],
    [/alone|solo|match/, 'userplus'],
    [/team|member/, 'users'],
    [/mix|stream|across/, 'shuffle'],
    [/selection|application|test/, 'clipboard'],
    [/grade|student|school|college|\+2/, 'cap'],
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

/** Highlight the last `n` words of a headline in orange. */
function Hl({ text, n = 1 }: { text: string; n?: number }) {
  const w = text.trim().split(/\s+/);
  const k = Math.max(w.length - n, 0);
  return (
    <>
      {w.slice(0, k).join(' ')} <span className="wj-hl">{w.slice(k).join(' ')}</span>
    </>
  );
}

/** Who can join: one wide photo band (students in the middle, plain green left and right), headline on the left, eligibility card on the right, curved edge into the next section. */
export function WhoCanJoin({ waveTo }: { waveTo?: string }) {
  const { current: e } = useSite();
  const d = useDetails();
  const items = list(d.eligibility, 'text').map((x) => x.text);
  if (!e || !items.length) return null;
  const title = has(d.whoTitle) ? d.whoTitle! : 'Your background doesn’t define your potential.';
  const lead = has(d.whoLead) ? d.whoLead! : e.audience;
  const img = /^https?:/.test(d.whoImage ?? '') ? d.whoImage! : `${import.meta.env.BASE_URL}${d.whoImage?.trim() ? d.whoImage.replace(/^\//, '') : 'who-band.webp'}`;
  return (
    <section id="who" className={`wj ${waveTo ? 'has-wave' : ''}`}>
      <img className="wj-band" src={img} alt="Students working together on a laptop" loading="lazy" decoding="async" />
      <div className="wj-in">
        <div className="wj-left">
          <p className="wj-label">Who can join ?</p>
          <h2 className="wj-title">
            <Hl text={title} />
          </h2>
          {has(lead) && <p className="wj-lead">{lead}</p>}
          <div className="wj-btns">
            <a href="#register" className="wj-cta" onClick={(x) => (x.preventDefault(), scrollToId('register'))}>
              Join the Challenge
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M7 17L17 7M9 7h8v8" />
              </svg>
            </a>
            <a href="#how" className="wj-more" onClick={(x) => (x.preventDefault(), scrollToId('how'))}>
              <span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                  <path d="M7 4l13 8-13 8z" />
                </svg>
              </span>
              Learn More
            </a>
          </div>
        </div>
        <ul className="wj-card">
          {items.map((t, i) => (
            <li key={i}>
              <span className="wj-ic">
                <Icon name={iconFor(t)} size={24} />
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>
      {waveTo && (
        <svg className="wj-wave" viewBox="0 0 1536 90" preserveAspectRatio="none" aria-hidden>
          <path d="M0 34 C 260 70, 520 8, 820 26 S 1300 40, 1536 6 V90 H0Z" fill={waveTo} />
          <path d="M0 34 C 260 70, 520 8, 820 26 S 1300 40, 1536 6" fill="none" stroke="rgba(255,133,27,.45)" strokeWidth="1.5" />
        </svg>
      )}
    </section>
  );
}

/** Skills / challenge cards: "The experience" band (see Experience.tsx). */
export function Challenges() {
  return <Experience />;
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

/** True once the element has scrolled into view (for one-time entrance animations). */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') return setSeen(true);
    const io = new IntersectionObserver(([en]) => en.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

const JUDGE_TONES = ['#ff851b', '#eea12e', '#e8650a', '#2e9c6c', '#4f8f7a', '#c2410c'];
const judgeIcon = (name: string) => {
  const t = name.toLowerCase();
  if (/problem|understand|research/.test(t)) return 'idea';
  if (/innovat|creativ|original/.test(t)) return 'rocket';
  if (/impact|useful|value/.test(t)) return 'star';
  if (/technical|execution|build|code/.test(t)) return 'gear';
  if (/present|pitch|validat|demo/.test(t)) return 'screen';
  return 'check';
};

/** Judging: headline + panel note · a ring of the weights that fills in on scroll · criteria with icons and bars. */
export function Judging() {
  const d = useDetails();
  const rows = list(d.judging, 'name').map((r) => ({ name: r.name, w: parseFloat(r.weight) || 0, weight: r.weight }));
  const [ref, seen] = useInView<HTMLDivElement>();
  if (!rows.length) return null;
  const total = rows.reduce((a, r) => a + r.w, 0) || 1;
  const max = Math.max(...rows.map((x) => x.w), 1);
  const R = 70;
  const C = 2 * Math.PI * R;
  const gap = rows.length > 1 ? C * 0.02 : 0;
  let at = 0;
  return (
    <section id="judging" className="jd">
      <span className="jd-dots" style={{ left: '30%', top: '62%' }} aria-hidden />
      <span className="jd-dots" style={{ right: '3%', top: '10%' }} aria-hidden />
      <div ref={ref} className={`wrap jd-grid ${seen ? 'is-in' : ''}`}>
        <div>
          <p className="jd-label">Judging</p>
          <h2 className="jd-title">
            How teams
            <br />
            are <span className="jd-hl">scored.</span>
          </h2>
          <svg className="jd-swoosh" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden>
            <path d="M4 12 C 80 2, 200 2, 296 9" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
          </svg>
          {has(d.judgingNote) && (
            <p className="jd-note">
              <Icon name="shield" />
              {d.judgingNote}
            </p>
          )}
        </div>

        <div className="jd-ring" role="img" aria-label={rows.map((r) => `${r.name} ${r.weight}%`).join(', ')}>
          <svg viewBox="0 0 180 180">
            <circle cx="90" cy="90" r={R} fill="none" className="jd-track" strokeWidth="26" />
            {rows.map((r, i) => {
              const len = Math.max((r.w / total) * C - gap, 0);
              const el = (
                <circle
                  key={i}
                  cx="90"
                  cy="90"
                  r={R}
                  fill="none"
                  stroke={JUDGE_TONES[i % JUDGE_TONES.length]}
                  strokeWidth="26"
                  strokeDasharray={`${seen ? len : 0} ${C}`}
                  strokeDashoffset={-at}
                  style={{ transitionDelay: `${0.15 + i * 0.12}s` }}
                />
              );
              at += (r.w / total) * C;
              return el;
            })}
          </svg>
          <div className="jd-center">
            <b>{rows.length}</b>
            <span>criteria</span>
          </div>
        </div>

        <ul className="jd-list">
          {rows.map((r, i) => {
            const c = JUDGE_TONES[i % JUDGE_TONES.length];
            return (
              <li key={i} className="jd-row" style={{ transitionDelay: `${0.1 + i * 0.08}s` }}>
                <span className="jd-ic" style={{ color: c, background: `color-mix(in oklab, ${c} 14%, transparent)` }}>
                  <Icon name={judgeIcon(r.name)} size={22} />
                </span>
                <div className="jd-mid">
                  <p className="jd-name">{r.name}</p>
                  <div className="jd-bar">
                    <i style={{ width: seen ? `${(r.w / max) * 100}%` : '0%', background: c, transitionDelay: `${0.3 + i * 0.1}s` }} />
                  </div>
                </div>
                <span className="jd-pc" style={{ color: c }}>
                  {r.weight}%
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ── prize artwork (drawn, no photos) ── */
function PrizeArt({ kind }: { kind: string }) {
  switch (kind) {
    case 'cash':
      return (
        <svg viewBox="0 0 120 110" aria-hidden>
          <path d="M44 14l6 10 8-14 8 14 6-10 4 18H40z" fill="#ffc266" stroke="#b8741a" strokeWidth="1.5" strokeLinejoin="round" />
          <g transform="translate(14 40)"><rect y="30" width="92" height="22" rx="3" fill="#cfe9c9" stroke="#6aa86e" /><rect y="30" width="92" height="5" fill="#9fd19a" /></g>
          <g transform="translate(10 32) rotate(-6 46 30)"><rect y="22" width="92" height="22" rx="3" fill="#dff2d8" stroke="#6aa86e" /><rect x="38" y="22" width="16" height="22" fill="#f6f1e7" stroke="#c9b58a" /><circle cx="20" cy="33" r="6" fill="none" stroke="#6aa86e" strokeWidth="2" /><circle cx="74" cy="33" r="6" fill="none" stroke="#6aa86e" strokeWidth="2" /></g>
          <g transform="translate(16 26) rotate(4 46 20)"><rect y="12" width="92" height="22" rx="3" fill="#e9f7e2" stroke="#6aa86e" /><rect x="38" y="12" width="16" height="22" fill="#f6f1e7" stroke="#c9b58a" /><text x="17" y="28" fontWeight="700" fontSize="11" fill="#4a8a52">Rs</text></g>
        </svg>
      );
    case 'trophy':
    case 'medal':
      return (
        <svg viewBox="0 0 120 120" aria-hidden>
          <defs><linearGradient id="pz-gold" x1="0" x2="1"><stop offset="0" stopColor="#fff0b8" /><stop offset=".45" stopColor="#ffc83d" /><stop offset="1" stopColor="#c47a0c" /></linearGradient></defs>
          <path d="M22 50c-6-10-4-24 4-30M98 50c6-10 4-24-4-30" stroke="#fff2c8" strokeWidth="3" fill="none" strokeLinecap="round" />
          <g fill="#fff2c8"><ellipse cx="20" cy="36" rx="4" ry="7" transform="rotate(-30 20 36)" /><ellipse cx="18" cy="48" rx="4" ry="7" transform="rotate(-60 18 48)" /><ellipse cx="100" cy="36" rx="4" ry="7" transform="rotate(30 100 36)" /><ellipse cx="102" cy="48" rx="4" ry="7" transform="rotate(60 102 48)" /></g>
          <path d="M38 16h44v22c0 14-10 24-22 24S38 52 38 38z" fill="url(#pz-gold)" />
          <path d="M38 22H28c0 12 6 18 12 18M82 22h10c0 12-6 18-12 18" stroke="#e0a21e" strokeWidth="5" fill="none" />
          <rect x="54" y="62" width="12" height="14" fill="#d9951a" /><rect x="42" y="76" width="36" height="10" rx="2" fill="url(#pz-gold)" />
          <rect x="36" y="86" width="48" height="16" rx="3" fill="#5a2a08" /><rect x="50" y="90" width="20" height="7" rx="1" fill="#ffc83d" />
          <path d="M50 22c-2 8 0 18 6 24" stroke="#fffbe6" strokeWidth="3" opacity=".7" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'idea':
      return (
        <svg viewBox="0 0 120 120" aria-hidden>
          <defs><radialGradient id="pz-glow"><stop offset="0" stopColor="#fff3c4" /><stop offset=".5" stopColor="#ffb13d" /><stop offset="1" stopColor="#ff851b" stopOpacity="0" /></radialGradient></defs>
          <circle cx="60" cy="46" r="46" fill="url(#pz-glow)" opacity=".85" />
          <g stroke="#ffd28a" strokeWidth="3" strokeLinecap="round"><path d="M60 4v8M24 18l6 6M96 18l-6 6M14 46h8M98 46h8" /></g>
          <path d="M60 20a24 24 0 0 0-14 43c3 2 4 5 4 9h20c0-4 1-7 4-9a24 24 0 0 0-14-43z" fill="#ffe9a8" stroke="#ffb13d" strokeWidth="2" />
          <path d="M54 72V56l6 6 6-6v16" stroke="#e8650a" strokeWidth="2.2" fill="none" />
          <rect x="50" y="72" width="20" height="6" rx="2" fill="#bfc6d6" /><rect x="51" y="79" width="18" height="6" rx="2" fill="#9aa3b8" /><rect x="54" y="86" width="12" height="5" rx="2" fill="#7c859c" />
          <g fill="#ffc266"><ellipse cx="34" cy="94" rx="3.5" ry="7" transform="rotate(-40 34 94)" /><ellipse cx="28" cy="84" rx="3.5" ry="7" transform="rotate(-20 28 84)" /><ellipse cx="86" cy="94" rx="3.5" ry="7" transform="rotate(40 86 94)" /><ellipse cx="92" cy="84" rx="3.5" ry="7" transform="rotate(20 92 84)" /></g>
        </svg>
      );
    case 'cert':
      return (
        <svg viewBox="0 0 120 120" aria-hidden>
          <g transform="rotate(-8 60 60)">
            <rect x="18" y="20" width="84" height="66" rx="3" fill="#fffaf0" stroke="#c9a96b" strokeWidth="2" />
            <rect x="24" y="26" width="72" height="54" rx="2" fill="none" stroke="#e3cf9f" strokeWidth="1.2" />
            <rect x="38" y="33" width="44" height="5" rx="2" fill="#2e7c58" />
            <rect x="32" y="44" width="56" height="3" rx="1.5" fill="#c9b58a" /><rect x="32" y="51" width="48" height="3" rx="1.5" fill="#c9b58a" /><rect x="32" y="58" width="52" height="3" rx="1.5" fill="#c9b58a" />
            <path d="M32 72c6-4 10 2 16-2" stroke="#4a5a50" strokeWidth="1.5" fill="none" />
          </g>
          <path d="M80 78l-6 26 9-6 6 8 3-24z" fill="#e8650a" /><path d="M94 78l2 25 6-8 9 5-7-24z" fill="#c2410c" />
          <circle cx="88" cy="76" r="14" fill="#ff851b" stroke="#ffd28a" strokeWidth="3" /><circle cx="88" cy="76" r="7" fill="none" stroke="#fff0d6" strokeWidth="1.5" />
        </svg>
      );
    case 'cap':
      return (
        <svg viewBox="0 0 120 120" aria-hidden>
          <rect x="22" y="86" width="76" height="12" rx="2" fill="#ff851b" /><rect x="22" y="86" width="76" height="3" fill="#ffc266" />
          <rect x="26" y="74" width="70" height="12" rx="2" fill="#f6f1e7" /><rect x="26" y="74" width="5" height="12" fill="#2e7c58" />
          <rect x="20" y="62" width="74" height="12" rx="2" fill="#e8650a" /><rect x="20" y="62" width="74" height="3" fill="#ffb13d" />
          <path d="M60 20L14 38l46 18 46-18z" fill="#1a1f24" stroke="#3a4450" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M36 47v10c8 6 40 6 48 0V47l-24 9z" fill="#111519" />
          <path d="M100 40v16" stroke="#ffc266" strokeWidth="2.5" /><path d="M96 56h8l-2 10h-4z" fill="#ffc266" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="40" fill="rgba(255,255,255,.12)" />
          <path d="M60 22l10 21 23 3-17 16 4 23-20-11-20 11 4-23-17-16 23-3z" fill="#ffc266" stroke="#fff2c8" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
  }
}
const prizeKind = (t: string) => {
  const s = t.toLowerCase();
  if (/cash|money|npr|rs\b/.test(s)) return 'cash';
  if (/troph|medal|first|second|third|winner|runner/.test(s)) return 'trophy';
  if (/innovat|special|presentation|award/.test(s)) return 'idea';
  if (/certific/.test(s)) return 'cert';
  if (/scholar|learning|course/.test(s)) return 'cap';
  return 'star';
};
const TILE_BG: Record<string, string> = {
  cash: 'linear-gradient(160deg,#2e7c58 0%,#164431 55%,#0d2a1e 100%)',
  trophy: 'linear-gradient(160deg,#ffb84d 0%,#e8650a 55%,#7a2e06 100%)',
  idea: 'linear-gradient(160deg,#3a2a7a 0%,#1f1a4a 55%,#0f0d26 100%)',
  cert: 'linear-gradient(160deg,#f4e8cf 0%,#d9c49b 55%,#8c6f3d 100%)',
  cap: 'linear-gradient(160deg,#1f6d7a 0%,#134552 55%,#0a242c 100%)',
  star: 'linear-gradient(160deg,#2b3a33 0%,#16241d 55%,#0b1510 100%)',
};
const CAP_ICON: Record<string, string> = { cash: 'cash', trophy: 'trophy', medal: 'medal', idea: 'star', cert: 'cert', cap: 'cap', star: 'star' };
const TILTS = ['-7deg', '4deg', '-3deg', '6deg', '-5deg', '3deg', '-4deg', '5deg'];

/** Prizes: Deckshift-style stack. Hover (or tap / focus) a card: it straightens and comes forward, the others spring apart. */
export function Prizes() {
  const { current: e } = useSite();
  const d = useDetails();
  const [focus, setFocus] = useState<number | null>(null);
  const items = list(d.prizeItems, 'text').map((x) => x.text);
  const ranked = (e?.prizes ?? []).filter((p) => has(p.place) && has(p.reward));
  const pool = d.prizePool?.trim();
  const cards = [
    ...ranked.map((p) => ({ title: p.place, big: p.reward, note: p.note, kind: 'trophy' })),
    ...items.map((t) => ({ title: t, big: '', note: '', kind: prizeKind(t) })),
  ];
  if (!cards.length && !pool) return null;
  const n = cards.length;
  return (
    <section id="prizes" className="pz">
      <svg className="pz-spark" style={{ left: '44%', top: '14%' }} viewBox="0 0 24 24" aria-hidden><path d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z" /></svg>
      <svg className="pz-spark pz-spark--sm" style={{ right: '6%', top: '10%' }} viewBox="0 0 24 24" aria-hidden><path d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z" /></svg>
      <div className="wrap pz-grid">
        <div>
          <p className="pz-label">Prizes</p>
          <h2 className="pz-title">
            What teams
            <br />
            <span className="pz-hl">take home.</span>
          </h2>
          <svg className="pz-swoosh" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden>
            <path d="M4 12 C 80 2, 200 2, 296 9" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
          </svg>
          {pool && (
            <p className="pz-pool">
              <span>Total prize pool</span>
              <b>{pool}</b>
            </p>
          )}
          {has(d.prizeNote) && <p className="pz-note">{d.prizeNote}</p>}
        </div>
        <div className={`pz-deck ${focus !== null ? 'has-focus' : ''}`} style={{ ['--n' as string]: n }} onMouseLeave={() => setFocus(null)}>
          {cards.map((c, i) => {
            const dist = focus === null ? 0 : i - focus;
            const push = focus === null || dist === 0 ? 0 : (Math.sign(dist) * 64) / Math.sqrt(Math.abs(dist));
            return (
              <article
                key={i}
                tabIndex={0}
                className={`pz-tile ${focus === i ? 'is-focus' : ''}`}
                style={{
                  ['--i' as string]: i,
                  ['--rot' as string]: focus === i ? '0deg' : TILTS[i % TILTS.length],
                  ['--dx' as string]: `${push}px`,
                  zIndex: focus === i ? 50 : focus === null ? i + 1 : 20 - Math.abs(dist),
                  background: TILE_BG[c.kind] ?? TILE_BG.star,
                }}
                onMouseEnter={() => setFocus(i)}
                onFocus={() => setFocus(i)}
                onClick={() => setFocus(i)}
              >
                <span className={`pz-num ${c.kind === 'cert' ? 'is-dark' : ''}`}>{String(i + 1).padStart(2, '0')}</span>
                <div className="pz-art">
                  <PrizeArt kind={c.kind} />
                </div>
                <div className="pz-cap">
                  {c.big && <b className="pz-amt">{c.big}</b>}
                  <span className="pz-cap-t">
                    <Icon name={CAP_ICON[c.kind] ?? 'star'} size={17} />
                    {c.title}
                  </span>
                  {c.note && <small>{c.note}</small>}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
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
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** Climber on the summit at sunset (picture from the design, public/summit.webp). */
function Summit() {
  return (
    <div className="rb-art" aria-hidden>
      <img src={`${import.meta.env.BASE_URL}summit.webp`} alt="" loading="lazy" decoding="async" />
    </div>
  );
}

/** Registration band, just above the form: big promise, three facts, deadline bar, register button. */
export function RegisterBand() {
  const { current: e } = useSite();
  const d = useDetails();
  if (!e?.registration_open) return null;
  const left = e.registration_closes ? daysTo(e.registration_closes) : null;
  const tag = (has(d.tagline) ? d.tagline! : 'From pressure to possibility').replace(/[.\s]+$/, '');
  const w = tag.split(/\s+/);
  const last = w.pop() ?? '';
  const line2 = w.length > 1 ? w.pop() : '';
  const hoursN = parseInt(d.hours ?? '', 10) || 9;
  const lead = has(d.ctaLead)
    ? d.ctaLead!
    : `Bring your team. Take on a real-world challenge.\nTurn ${NUM_WORDS[hoursN] ?? hoursN} hours of pressure into something meaningful.`;
  const team = e.team_min === e.team_max ? `${e.team_min}` : `${e.team_min}–${e.team_max}`;
  const freeToApply = e.fee_policy === 'after_selection' || !e.fee_npr;
  const fee = `NPR ${e.fee_npr.toLocaleString('en-IN')}`;
  const feeNote = !e.fee_npr
    ? 'No fee for teams.'
    : e.fee_policy === 'after_selection'
      ? `${fee} per team, payable only after selection.`
      : feePolicyText(e.fee_npr, e.fee_policy);
  const stats = [
    { icon: 'users', big: team, small: 'Members per team' },
    { icon: 'clock', big: String(hoursN).padStart(2, '0'), small: 'Hours to build' },
    freeToApply ? { icon: 'star', big: 'FREE', small: 'To apply' } : { icon: 'ticket', big: fee, small: 'Per team' },
  ];
  return (
    <section id="cta" className="rb">
      <Summit />
      <svg className="rb-curves" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden>
        <path d="M0 0H190C120 40 60 110 0 190Z" fill="#ff851b" />
        <path d="M0 150C70 80 140 30 230 0" stroke="#ff851b" strokeWidth="2" fill="none" opacity=".5" />
        <path d="M0 700C130 750 300 778 520 790C320 798 140 785 0 770Z" fill="#ff851b" opacity=".9" />
        <path d="M1440 560C1330 660 1180 735 960 770C1180 760 1330 720 1440 690Z" fill="#ff851b" opacity=".95" />
        <path d="M1440 470C1320 600 1170 700 960 780" stroke="#ff851b" strokeWidth="2" fill="none" opacity=".5" />
      </svg>
      <div className="wrap rb-in">
        <p className="rb-pill">
          <i />
          Registration open
        </p>
        <h2 className="rb-title">
          {w.join(' ')}
          <br />
          {line2} <span className="rb-hl">{last}.</span>
        </h2>
        <p className="rb-lead">{lead}</p>
        <ul className="rb-stats">
          {stats.map((s) => (
            <li key={s.small}>
              <Icon name={s.icon} size={34} />
              <b>{s.big}</b>
              <span>{s.small}</span>
            </li>
          ))}
        </ul>
        <div className="rb-bottom">
          <div className="rb-deadline">
            <span className="rb-cal">
              <Icon name="calendar" size={26} />
            </span>
            <div className="rb-dl">
              <span>Registration deadline</span>
              <b>{e.registration_closes ? formatLong(e.registration_closes) : 'To be announced'}</b>
            </div>
            {left !== null && left >= 0 && (
              <div className="rb-left">
                <b>{left}</b>
                <span>{left === 1 ? 'day' : 'days'} left to apply</span>
              </div>
            )}
            <p className="rb-fee">{feeNote}</p>
          </div>
          <button type="button" className="rb-btn" onClick={() => scrollToId('register')}>
            Register your team
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
const formatLong = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kathmandu' });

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
  { id: 'tracks', label: 'Tracks (AI, FinTech…)', hint: 'the cards; the 3D brain in the banner always shows them' },
  { id: 'who', label: 'Who can join' },
  { id: 'how', label: 'How it works' },
  { id: 'dates', label: 'Key dates' },
  { id: 'schedule', label: 'Event-day schedule' },
  { id: 'judging', label: 'Judging' },
  { id: 'prizes', label: 'Prizes' },
  { id: 'safety', label: 'Safety' },
  { id: 'orbit', label: 'Editions (planets)' },
  { id: 'showcase', label: 'Winning projects' },
  { id: 'cta', label: 'Register banner', hint: 'with days left to apply' },
  { id: 'register', label: 'Registration form' },
  { id: 'faq', label: 'FAQ' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'partner', label: 'Partner with us' },
  { id: 'contact', label: 'Contact' },
];
export const TONES = [
  { id: 'dark', label: 'Deep forest' },
  { id: 'forest', label: 'Forest green' },
  { id: 'ivory', label: 'Warm ivory' },
  { id: 'sage', label: 'Soft sage' },
  { id: 'orange', label: 'Orange' },
];
/** sections with their own fixed look (3D views or a designed background) */
export const FIXED_TONE = new Set(['facts', 'challenges', 'cta', 'who', 'how', 'dates', 'prizes', 'orbit', 'register']);
/** Forest & Citrus flow: dark hero → ivory → sage → photo band → ivory steps → dark dates → … → dark registration and footer */
export const DEFAULT_TONES: Record<string, string> = {
  about: 'ivory', challenges: 'forest', tracks: 'dark', schedule: 'ivory', judging: 'forest',
  safety: 'ivory', showcase: 'forest', sponsors: 'forest', partner: 'dark', faq: 'ivory', contact: 'dark',
};
/** old saved names → current ones */
const TONE_ALIAS: Record<string, string> = { cream: 'ivory', black: 'forest' };
export function useTone() {
  const { current } = useSite();
  const t = current?.details?.tones ?? {};
  return (id: string) => {
    if (FIXED_TONE.has(id)) return 'dark';
    const v = t[id] || DEFAULT_TONES[id] || 'dark';
    return TONE_ALIAS[v] ?? v;
  };
}
export function useShown() {
  const { current } = useSite();
  const hidden = current?.details?.hidden ?? [];
  return (id: string) => !hidden.includes(id);
}
