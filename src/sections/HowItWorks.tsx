import { useSite } from '../lib/store';
import { filledDetails, teamLabel } from '../lib/data';

const ICONS: Record<string, React.ReactNode> = {
  register: <path d="M7 3h7l4 4v8M14 3v4h4M9 11h5M9 14h3M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6M14.5 20.5l5.5-5.5 1.5 1.5-5.5 5.5H14.5z" />,
  confirm: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.6 2.6L16 9.7" />,
  build: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
  showcase: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4M8.5 20h7M9.5 17h5v3h-5zM12 7.2l.7 1.3 1.4.2-1 1 .2 1.4-1.3-.7-1.3.7.2-1.4-1-1 1.4-.2z" />,
};
const KINDS = ['register', 'confirm', 'build', 'showcase'];
const kindFor = (title: string, i: number) => {
  const t = title.toLowerCase();
  if (/regist|apply|sign/.test(t)) return 'register';
  if (/confirm|select|accept/.test(t)) return 'confirm';
  if (/build|hack|code|make/.test(t)) return 'build';
  if (/show|demo|present|judg|pitch|award/.test(t)) return 'showcase';
  return KINDS[i % KINDS.length];
};
const WORDS = ['', 'one step', 'two steps', 'three steps', 'four steps', 'five steps', 'six steps'];

/** How it works: cream band, headline on the left, numbered steps joined by lines, Kathmandu skyline along the bottom. */
// `gl` is kept so Home can pass it; the steps don't use WebGL.
export default function HowItWorks({ waveTo }: { gl?: boolean; waveTo?: string }) {
  const { current } = useSite();
  const d = filledDetails(current);
  const team = current ? teamLabel(current.team_min, current.team_max).replace(' members', '') : '3–4';
  const custom = (d.steps ?? []).filter((s) => s.title?.trim());
  const fallback = [
    { title: 'Register', text: `Register your team of ${team}. Individual applications aren’t accepted.` },
    { title: 'Get confirmed', text: 'Selected teams receive a confirmation.' },
    { title: 'Build', text: 'Explore the challenge with mentors in the room.' },
    { title: 'Showcase', text: 'Present your solution to the judges.' },
  ];
  const steps = custom.length ? custom : fallback;
  const count = WORDS[steps.length] ?? `${steps.length} steps`;
  const title = d.howTitle?.trim();
  const lead = d.howLead?.trim() || 'A simple journey. A big opportunity.';
  const base = import.meta.env.BASE_URL;

  return (
    <section id="how" className="hw">
      <span className="hw-grid-deco" aria-hidden />
      <div className="wrap hw-grid">
        <div>
          <p className="hw-label">How it works ?</p>
          <h2 className="hw-title">
            {title ? (
              title
            ) : (
              <>
                From sign-up to stage in <span className="hw-hl">{count}.</span>
              </>
            )}
          </h2>
          <p className="hw-lead">{lead}</p>
        </div>
        <ol className="hw-steps" style={{ ['--n' as string]: steps.length }}>
          {steps.map((s, i) => (
            <li key={i} className="hw-step" style={{ transitionDelay: `${i * 0.08}s` }}>
              <span className="hw-num">{String(i + 1).padStart(2, '0')}</span>
              <div className="hw-row">
                <span className="hw-ic">
                  <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    {ICONS[kindFor(s.title, i)]}
                  </svg>
                </span>
                {i < steps.length - 1 && <span className="hw-line" aria-hidden />}
              </div>
              <h3 className="hw-name">{s.title}</h3>
              {s.text?.trim() && <p className="hw-text">{s.text}</p>}
            </li>
          ))}
        </ol>
      </div>
      <div className="hw-foot" aria-hidden>
        <img src={`${base}kathmandu-skyline.webp`} alt="" loading="lazy" />
        <span className="hw-wave" style={waveTo ? { background: waveTo } : undefined} />
        <span className="hw-wave2" />
      </div>
    </section>
  );
}
