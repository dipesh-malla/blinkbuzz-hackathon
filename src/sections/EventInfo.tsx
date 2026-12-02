import type { ReactNode } from "react";
import { Section } from "../components/ui";
import { useSite } from "../lib/store";
import { feeLabel, feePolicyText, formatDate, teamLabel } from "../lib/data";
import { scrollToId } from "../hooks/useSmoothScroll";
import type { EditionDetails } from "../lib/types";

/**
 * Event-page sections for the current edition. Every block reads Admin → Event page
 * and stays hidden until it has content.
 */
function useDetails(): EditionDetails {
  const { current } = useSite();
  return current?.details ?? {};
}
const has = (s?: string) => !!s && s.trim().length > 0;
const list = <T,>(a?: T[], key?: keyof T) =>
  (a ?? []).filter((x) => (key ? has(String(x[key] ?? "")) : true));

function Dot() {
  return (
    <span
      className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
      aria-hidden
    />
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((t, i) => (
        <li
          key={i}
          className="flex gap-3 text-[16px] leading-relaxed text-ink/85"
        >
          <Dot />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Head({
  title,
  muted,
  lead,
}: {
  title: ReactNode;
  muted?: string;
  lead?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
      <h2 data-reveal className="h-section lg:col-span-7">
        {title} {muted && <span className="text-muted">{muted}</span>}
      </h2>
      {lead && (
        <p data-reveal className="lead lg:col-span-5 lg:justify-self-end">
          {lead}
        </p>
      )}
    </div>
  );
}

/** The facts strip under the hero: date, place, who, length, team size, fee, places. */
export function FactsStrip() {
  const { current: e } = useSite();
  const d = useDetails();
  if (!e) return null;
  const levels = (e.participant_levels ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const who = levels.length
    ? `${levels[0]}${levels.length > 1 ? ` – ${levels.at(-1)!.replace(/^grade\s*/i, "")}` : ""}`
    : e.audience;
  const facts: [string, string, string?][] = [
    [
      "Date",
      e.starts_at ? formatDate(e.starts_at) : "To be announced",
      d.dateNote,
    ],
    ["Where", e.venue ?? "To be announced"],
    ["Who", who],
    ...(has(d.hours) ? ([["Length", d.hours!]] as [string, string][]) : []),
    ["Team", teamLabel(e.team_min, e.team_max)],
    [
      "Entry",
      e.fee_npr > 0 ? `${feeLabel(e.fee_npr)} / team` : "Free",
      e.fee_npr > 0 && (e.fee_policy ?? "after_selection") === "after_selection"
        ? "after selection"
        : undefined,
    ],
    ...(has(d.places) ? ([["Places", d.places!]] as [string, string][]) : []),
  ];
  return (
    <section id="facts" className="relative z-[2] -mt-6 pb-4">
      <div className="wrap">
        <dl className="glass grid grid-cols-2 overflow-hidden rounded-[calc(24px*var(--rk))] sm:grid-cols-3 lg:grid-cols-7">
          {facts.map(([k, v, sub]) => (
            <div
              key={k}
              className="border-b border-r border-line px-5 py-4 last:border-r-0 lg:border-b-0"
            >
              <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                {k}
              </dt>
              <dd className="mt-1.5 text-[15.5px] font-medium leading-snug">
                {v}
              </dd>
              {sub && (
                <dd className="mt-0.5 text-[12.5px] text-muted">{sub}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** About + why it matters. */
export function About() {
  const { brand } = useSite();
  const d = useDetails();
  if (!has(d.about) && !has(d.statFigure)) return null;
  return (
    <Section id="about" tag={`About ${brand}`}>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {has(d.fullName) && (
            <p
              data-reveal
              className="font-mono text-[12px] uppercase tracking-[0.1em] text-accent"
            >
              {brand} · {d.fullName}
            </p>
          )}
          <h2 data-reveal className="h-section mt-4">
            {has(d.tagline) ? d.tagline : "Why we run it."}
          </h2>
          {has(d.about) &&
            d.about!.split(/\n{2,}/).map((p, i) => (
              <p key={i} data-reveal className="lead mt-6 max-w-[60ch]">
                {p}
              </p>
            ))}
          {has(d.disclaimer) && (
            <p
              data-reveal
              className="mt-7 flex max-w-[60ch] gap-3 rounded-2xl border border-line bg-bg/50 p-4 text-[14.5px] text-ink/80"
            >
              <span className="font-mono text-accent" aria-hidden>
                i
              </span>
              {d.disclaimer}
            </p>
          )}
        </div>
        {has(d.statFigure) && (
          <aside
            data-reveal
            className="glass flex flex-col justify-between rounded-[calc(28px*var(--rk))] p-7 md:p-9 lg:col-span-5"
          >
            <p className="tag">Why it matters</p>
            <div className="mt-8">
              <p className="grad-text text-[clamp(64px,8vw,112px)] font-semibold leading-none tracking-[-0.04em]">
                {d.statFigure}
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
                {d.statText}
              </p>
            </div>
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
  const items = list(d.eligibility, "text").map((x) => x.text);
  if (!e || !items.length) return null;
  return (
    <Section id="who" tag="Who can join">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <h2 data-reveal className="h-section lg:col-span-5">
          {e.audience}
          <span className="text-muted">.</span>
        </h2>
        <div className="glass rounded-[calc(28px*var(--rk))] p-7 md:p-9 lg:col-span-7">
          <Bullets items={items} />
          <p className="mt-7 border-t border-line pt-5 text-[14.5px] text-muted">
            {feePolicyText(e.fee_npr, e.fee_policy)}
          </p>
        </div>
      </div>
    </Section>
  );
}

/** Key dates from the edition timeline. */
export function KeyDates() {
  const { current: e } = useSite();
  const items = (e?.timeline ?? []).filter((t) => has(t.label));
  if (!items.length) return null;
  const fmt = (s: string) => (/^\d{4}-\d{2}-\d{2}/.test(s) ? formatDate(s) : s);
  return (
    <Section id="dates" tag="Key dates">
      <Head title="Mark the" muted="calendar." />
      <ol className="head-gap grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {items.map((t, i) => (
          <li
            key={i}
            data-reveal={i % 4}
            className="glass relative overflow-hidden rounded-[calc(22px*var(--rk))] p-5"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent">
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="mt-3 text-[19px] font-medium tracking-[-0.015em]">
              {fmt(t.date)}
            </p>
            <p className="mt-1.5 text-[14.5px] text-muted">{t.label}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Schedule() {
  const d = useDetails();
  const rows = list(d.schedule, "session");
  if (d.showSchedule !== "true" || !rows.length) return null;
  return (
    <Section id="schedule" tag="Event day">
      <Head title="The day," muted="hour by hour." lead={d.scheduleNote} />
      <ol className="glass head-gap overflow-hidden rounded-[calc(26px*var(--rk))]">
        {rows.map((r, i) => (
          <li
            key={i}
            data-reveal={i % 3}
            className="grid grid-cols-[72px_1fr] gap-4 border-b border-line px-5 py-4 last:border-b-0 sm:grid-cols-[96px_120px_1fr] md:px-8"
          >
            <span className="font-mono text-[15px] text-accent">{r.time}</span>
            <span className="hidden text-[14px] text-muted sm:block">
              {r.length}
            </span>
            <span className="text-[15.5px]">
              {r.session}
              <span className="block text-[13px] text-muted sm:hidden">
                {r.length}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Judging() {
  const d = useDetails();
  const rows = list(d.judging, "name");
  if (!rows.length) return null;
  const max = Math.max(...rows.map((x) => parseFloat(x.weight) || 0), 1);
  return (
    <Section id="judging" tag="Judging">
      <Head title="How teams" muted="are scored." lead={d.judgingNote} />
      <div className="glass head-gap rounded-[calc(26px*var(--rk))] p-6 md:p-9">
        <ul className="space-y-5">
          {rows.map((r, i) => {
            const w = parseFloat(r.weight) || 0;
            return (
              <li key={i} data-reveal={i % 3}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[16.5px]">{r.name}</span>
                  <span className="font-mono text-[15px] text-accent">
                    {r.weight}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line/60">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent),var(--accent2))]"
                    style={{ width: `${(w / max) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

export function Prizes() {
  const { current: e } = useSite();
  const d = useDetails();
  const items = list(d.prizeItems, "text").map((x) => x.text);
  const ranked = (e?.prizes ?? []).filter((p) => has(p.place));
  if (!items.length && !ranked.length) return null;
  return (
    <Section id="prizes" tag="Prizes">
      <Head title="What teams" muted="take home." lead={d.prizeNote} />
      {ranked.length > 0 && (
        <div className="head-gap grid grid-cols-1 gap-3 sm:grid-cols-3">
          {ranked.map((p, i) => (
            <div
              key={i}
              data-reveal={i % 3}
              className="glass rounded-[calc(22px*var(--rk))] p-6"
            >
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-muted">
                {p.place}
              </p>
              <p className="mt-2 text-[26px] font-medium tracking-[-0.02em]">
                {p.reward}
              </p>
            </div>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <ul
          className={`${ranked.length ? "mt-4" : "head-gap"} grid grid-cols-1 gap-3 sm:grid-cols-2 ${["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4", "lg:grid-cols-5"][Math.min(items.length, 5)]}`}
        >
          {items.map((t, i) => (
            <li
              key={i}
              data-reveal={i % 4}
              className="glass card-lift rounded-[calc(22px*var(--rk))] p-6"
            >
              <span className="font-mono text-[12px] text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="mt-6 text-[18px] font-medium leading-snug tracking-[-0.01em]">
                {t}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function Safety() {
  const d = useDetails();
  const items = list(d.safety, "text").map((x) => x.text);
  if (!items.length) return null;
  return (
    <Section id="safety" tag="Safety">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 data-reveal className="h-section">
            For parents <span className="text-muted">and schools.</span>
          </h2>
          <p data-reveal className="lead mt-5 max-w-[38ch]">
            How we look after every student on the day.
          </p>
        </div>
        <div className="glass rounded-[calc(28px*var(--rk))] p-7 md:p-9 lg:col-span-7">
          <Bullets items={items} />
        </div>
      </div>
    </Section>
  );
}

export function PartnerWithUs() {
  const { sponsorEmail, brand } = useSite();
  const d = useDetails();
  const pk = list(d.packages, "name");
  const rules = list(d.sponsorRules, "text").map((x) => x.text);
  if (!pk.length && !has(d.inKind)) return null;
  return (
    <Section id="partner" tag="Partner with us">
      <Head
        title="Back the"
        muted="next generation."
        lead={
          <>
            Support {brand} as a sponsor or in-kind partner. Write to{" "}
            <a
              className="link-draw text-ink"
              href={`mailto:${sponsorEmail}?subject=${encodeURIComponent(`${brand} partnership`)}`}
            >
              {sponsorEmail}
            </a>
            .
          </>
        }
      />
      {pk.length > 0 && (
        <div className="head-gap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pk.map((p, i) => (
            <div
              key={i}
              data-reveal={i % 3}
              className="glass card-lift flex flex-col rounded-[calc(22px*var(--rk))] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-[18px] font-medium">{p.name}</p>
                {has(p.slots) && (
                  <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] text-muted">
                    {p.slots} {p.slots === "1" ? "slot" : "slots"}
                  </span>
                )}
              </div>
              <p className="mt-6 text-[26px] font-medium tracking-[-0.02em] text-accent">
                {p.price}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(has(d.inKind) || rules.length > 0) && (
          <div
            data-reveal
            className="rounded-[calc(22px*var(--rk))] border border-line p-6"
          >
            {has(d.inKind) && (
              <p className="text-[15.5px] text-ink/85">{d.inKind}</p>
            )}
            {rules.length > 0 && (
              <div
                className={
                  has(d.inKind) ? "mt-5 border-t border-line pt-5" : ""
                }
              >
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  Sponsor rules
                </p>
                <Bullets items={rules} />
              </div>
            )}
          </div>
        )}
        <div
          data-reveal
          className="flex flex-col justify-between gap-5 rounded-[calc(22px*var(--rk))] border border-line p-6"
        >
          <div>
            <p className="text-[19px] font-medium">Interested in partnering?</p>
            <p className="mt-2 text-[15px] text-muted">
              {has(d.proposalUrl)
                ? "Read the full proposal, or send us your details and we’ll get back to you."
                : "Send us your details and we’ll send you the full sponsorship proposal."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {has(d.proposalUrl) && (
              <a
                className="btn btn-primary"
                href={d.proposalUrl}
                target="_blank"
                rel="noopener"
              >
                Download the sponsorship proposal
              </a>
            )}
            <button
              className="btn btn-ghost"
              onClick={() => {
                scrollToId("sponsors");
                window.dispatchEvent(new Event("open-partner-form"));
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
  const people = list(d.contacts, "name");
  if (!contactEmail && !people.length) return null;
  const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;
  return (
    <Section id="contact" tag="Contact">
      <Head
        title="Talk to"
        muted="the team."
        lead={
          has(d.organiser)
            ? `${brand} is organised by ${d.organiser}.`
            : undefined
        }
      />
      <div className="head-gap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {contactEmail && (
          <a
            data-reveal
            href={`mailto:${contactEmail}`}
            className="glass card-lift rounded-[calc(22px*var(--rk))] p-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              Email
            </p>
            <p className="mt-3 break-all text-[19px] font-medium">
              {contactEmail}
            </p>
          </a>
        )}
        {people.map((p, i) => (
          <a
            key={i}
            data-reveal={(i + 1) % 3}
            href={tel(p.phone)}
            className="glass card-lift rounded-[calc(22px*var(--rk))] p-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              {p.name}
            </p>
            <p className="mt-3 text-[19px] font-medium">{p.phone}</p>
          </a>
        ))}
      </div>
    </Section>
  );
}
