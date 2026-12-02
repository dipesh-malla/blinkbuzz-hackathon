import { useSite } from '../lib/store';
import { filledDetails } from '../lib/data';

/**
 * What you'll gain (home id: challenges) on soft sage: centred heading, then a balanced 3×2 grid of
 * equal white cards. One icon family, one accent colour; nothing depends on hover.
 * Content: Admin → Event page → Skills / challenge cards. Wrap words in *stars* to put them on the orange thread.
 */

const ICONS: Record<string, React.ReactNode> = {
  think: <path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4M8.5 9.5a3 3 0 0 1 3-2" />,
  idea: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />,
  team: <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2.2.6 3.5 2.6 3.5 6" />,
  test: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 14h9" />,
  pitch: <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3.5 3.5 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />,
  time: <path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2h5M19 5l1.5 1.5" />,
};
const ORDER = ['think', 'idea', 'team', 'test', 'pitch', 'time'];
const iconFor = (name: string, i: number) => {
  const t = name.toLowerCase();
  if (/critic|think|analy|question/.test(t)) return 'think';
  if (/test|research|user|prototype/.test(t)) return 'test';
  if (/creat|solution|idea|innovat|solv/.test(t)) return 'idea';
  if (/team|together|collab|people/.test(t)) return 'team';
  if (/pitch|present|communicat|speak|story/.test(t)) return 'pitch';
  if (/pressure|time|deadline|deliver/.test(t)) return 'time';
  return ORDER[i % ORDER.length];
};

function Title({ text }: { text: string }) {
  const parts = text.split('*');
  const thread = (p: string, k: number) => (
    <span key={k} className="thr">
      {p}
      <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden>
        <path d="M4 14 C 90 4, 210 3, 296 10" />
      </svg>
    </span>
  );
  if (parts.length >= 3) return <>{parts.map((p, i) => (i % 2 ? thread(p, i) : <span key={i}>{p}</span>))}</>;
  const w = text.trim().split(/\s+/);
  return (
    <>
      {w.slice(0, -1).join(' ')} {thread(w.at(-1) ?? '', 1)}
    </>
  );
}

export default function Experience() {
  const { current } = useSite();
  const d = filledDetails(current);
  const items = (d.challenges ?? []).filter((c) => c.name?.trim());
  if (!items.length) return null;
  const tag = d.challengeTag?.trim() || 'What you’ll gain';
  const title = d.challengeTitle?.trim() || 'Skills you’ll *sharpen.*';
  const label = d.challengeLabel?.trim() || 'Skill';
  return (
    <section id="challenges" className="gn">
      <div className="wrap">
        <div className="gn-head">
          <p className="kk">
            <i aria-hidden />
            {tag}
          </p>
          <h2 data-reveal className="gn-title">
            <Title text={title} />
          </h2>
          {d.challengeIntro?.trim() && <p className="gn-lead">{d.challengeIntro}</p>}
        </div>
        <ul className="gn-grid">
          {items.map((c, i) => (
            <li key={i} className="gn-card" data-reveal={i % 3}>
              <span className="gn-ic">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[iconFor(c.name, i)]}
                </svg>
              </span>
              <span className="gn-num">
                {label} {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="gn-name">{c.name}</h3>
              {c.text?.trim() && <p className="gn-text">{c.text}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
