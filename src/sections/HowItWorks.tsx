import { useEffect, useRef, useState } from 'react';
import { useSite } from '../lib/store';
import { filledDetails, teamLabel } from '../lib/data';

/* one line-icon family: 24px grid, 1.6 stroke */
const ICONS: Record<string, React.ReactNode> = {
  register: <path d="M8 3h6l4 4v13H6V3h2M14 3v4h4M9 12h6M9 16h4" />,
  consent: <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" />,
  day: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" />,
  report: <path d="M5 21V4h10l4 4v13zM15 4v4h4M9 17v-3M12 17v-6M15 17v-4" />,
  build: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
  showcase: <path d="M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8.5 20h7M9.5 17h5v3h-5z" />,
};
const KINDS = ['register', 'consent', 'day', 'report'];
const kindFor = (title: string, i: number) => {
  const t = title.toLowerCase();
  if (/regist|apply|sign/.test(t)) return 'register';
  if (/select|consent|confirm/.test(t)) return 'consent';
  if (/report|after|follow/.test(t)) return 'report';
  if (/event|day|hack/.test(t)) return 'day';
  if (/build|code|make/.test(t)) return 'build';
  if (/show|demo|present|judg|pitch/.test(t)) return 'showcase';
  return KINDS[i % KINDS.length];
};
const WORDS = ['', 'one step', 'two steps', 'three steps', 'four steps', 'five steps', 'six steps'];

/** How it works (deep forest): a connected timeline, horizontal on wide screens and vertical on phones. The orange line draws in once. */
// `gl` is kept so Home can pass it; the steps don't use WebGL.
export default function HowItWorks(_props: { gl?: boolean }) {
  const { current } = useSite();
  const d = filledDetails(current);
  const team = current ? teamLabel(current.team_min, current.team_max).replace(' members', '') : '';
  const custom = (d.steps ?? []).filter((s) => s.title?.trim());
  const fallback = [
    { title: 'Register', text: `Apply as a team${team ? ` of ${team}` : ''} or on your own.` },
    { title: 'Selection and consent', text: 'Selected teams are confirmed and a guardian signs consent for every participant under 18.' },
    { title: 'Event day', text: 'The problem is revealed, then teams research, build and test with mentors, and present.' },
    { title: 'Report', text: 'Partners and schools receive a report after the event.' },
  ];
  const steps = custom.length ? custom : fallback;
  const title = d.howTitle?.trim();
  const lead = d.howLead?.trim();
  const ref = useRef<HTMLOListElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || drawn) return;
    if (typeof IntersectionObserver === 'undefined') return setDrawn(true);
    const io = new IntersectionObserver(([en]) => en.isIntersecting && (setDrawn(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [drawn]);

  return (
    <section id="how" className="tl">
      <div className="wrap">
        <div className="tl-head">
          <p className="kk kk--dark">
            <i aria-hidden />
            How it works
          </p>
          <h2 data-reveal className="tl-title">
            {title || (
              <>
                From sign-up to stage in{' '}
                <span className="thr">
                  {WORDS[steps.length] ?? `${steps.length} steps`}.
                  <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden>
                    <path d="M4 14 C 90 4, 210 3, 296 10" />
                  </svg>
                </span>
              </>
            )}
          </h2>
          {lead && <p className="tl-lead">{lead}</p>}
        </div>
        <ol ref={ref} className={`tl-steps ${drawn ? 'is-drawn' : ''}`} style={{ ['--n' as string]: steps.length }}>
          <span className="tl-line" aria-hidden />
          {steps.map((s, i) => (
            <li key={i} className="tl-step" style={{ ['--i' as string]: i }}>
              <span className="tl-node">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[kindFor(s.title, i)]}
                </svg>
              </span>
              <span className="tl-num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="tl-name">{s.title}</h3>
              {s.text?.trim() && <p className="tl-text">{s.text}</p>}
            </li>
          ))}
        </ol>
      </div>
      <svg className="tl-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
        <path d="M0 60 C 360 10, 760 100, 1080 50 S 1380 30, 1440 40 V90 H0Z" fill="#dde8dd" />
      </svg>
    </section>
  );
}
