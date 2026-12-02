import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useSite } from '../lib/store';
import { filledDetails } from '../lib/data';

/**
 * "The experience" (home id: challenges): dark forest band, 3D light bulb on a stacked pedestal that
 * tilts with the pointer, and six light cards with drawn 3D-style objects. Content comes from
 * Admin → Event page → Skills / challenge cards. Wrap words in *stars* in the heading to make them orange.
 */

type Kind = 'search' | 'bulb' | 'people' | 'laptop' | 'megaphone' | 'watch';
const ORDER: Kind[] = ['search', 'bulb', 'people', 'laptop', 'megaphone', 'watch'];
const kindFor = (name: string, i: number): Kind => {
  const t = name.toLowerCase();
  if (/critic|think|analy|question|research/.test(t)) return 'search';
  if (/test|build|code|prototype|tech/.test(t)) return 'laptop';
  if (/creat|solution|idea|innovat|solv/.test(t)) return 'bulb';
  if (/team|together|collab|people/.test(t)) return 'people';
  if (/pitch|present|communicat|speak|story/.test(t)) return 'megaphone';
  if (/pressure|time|deadline|deliver|fast/.test(t)) return 'watch';
  return ORDER[i % ORDER.length];
};
const TINT: Record<Kind, string> = {
  search: 'rgba(255,133,27,.28)',
  bulb: 'rgba(255,170,60,.32)',
  people: 'rgba(120,180,130,.38)',
  laptop: 'rgba(160,175,165,.28)',
  megaphone: 'rgba(150,120,255,.22)',
  watch: 'rgba(120,180,130,.34)',
};

/** "A test of *what you can do.*" → orange part; with no stars the last three words are orange. */
function Title({ text }: { text: string }) {
  const parts = text.split('*');
  if (parts.length >= 3) {
    return (
      <>
        {parts.map((p, i) =>
          i % 2 ? (
            <span key={i} className="xp-hl">
              {p}
              <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden>
                <path d="M4 14 C 90 4, 210 3, 296 10" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </span>
          ) : (
            p.split('. ').map((s, j, a) => (
              <span key={`${i}-${j}`}>
                {s}
                {j < a.length - 1 ? '.' : ''}
                {j < a.length - 1 && <br />}
              </span>
            ))
          ),
        )}
      </>
    );
  }
  const w = text.trim().split(/\s+/);
  return (
    <>
      {w.slice(0, -3).join(' ')}{' '}
      <span className="xp-hl">{w.slice(-3).join(' ')}</span>
    </>
  );
}

/* ── drawn objects (gradients + highlights for a 3D look) ── */
const ART: Record<Kind, ReactNode> = {
  search: (
    <svg viewBox="0 0 120 120">
      <defs>
        <radialGradient id="xa-lens" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffffff" stopOpacity=".95" /><stop offset=".55" stopColor="#e9e4ff" stopOpacity=".55" /><stop offset="1" stopColor="#b9a8ff" stopOpacity=".35" /></radialGradient>
        <linearGradient id="xa-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9b8ff" /><stop offset=".5" stopColor="#7d63f0" /><stop offset="1" stopColor="#4b35b8" /></linearGradient>
        <linearGradient id="xa-handle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffb46b" /><stop offset=".5" stopColor="#ff851b" /><stop offset="1" stopColor="#c45a07" /></linearGradient>
      </defs>
      <ellipse cx="66" cy="108" rx="36" ry="6" fill="#0b1913" opacity=".14" />
      <rect x="66" y="64" width="16" height="44" rx="8" transform="rotate(-42 74 86)" fill="url(#xa-handle)" />
      <rect x="69" y="66" width="5" height="38" rx="2.5" transform="rotate(-42 74 86)" fill="#fff" opacity=".35" />
      <circle cx="50" cy="48" r="32" fill="url(#xa-ring)" />
      <circle cx="50" cy="48" r="23" fill="url(#xa-lens)" />
      <path d="M33 38a20 20 0 0 1 14-11" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".9" />
    </svg>
  ),
  bulb: (
    <svg viewBox="0 0 120 120">
      <defs>
        <radialGradient id="xb-g" cx=".4" cy=".35" r=".75"><stop offset="0" stopColor="#fff4c9" /><stop offset=".45" stopColor="#ffc14a" /><stop offset="1" stopColor="#ff851b" /></radialGradient>
        <linearGradient id="xb-m" x1="0" x2="1"><stop offset="0" stopColor="#9aa0a8" /><stop offset=".45" stopColor="#f1f2f4" /><stop offset="1" stopColor="#7d838c" /></linearGradient>
      </defs>
      <g stroke="#ff851b" strokeWidth="4" strokeLinecap="round"><path d="M60 4v10M24 18l7 7M96 18l-7 7M12 50h10M98 50h10" /></g>
      <circle cx="60" cy="50" r="30" fill="url(#xb-g)" />
      <path d="M52 66V54l8 6 8-6v12" stroke="#c45a07" strokeWidth="2.6" fill="none" strokeLinejoin="round" />
      <path d="M42 40a20 20 0 0 1 12-12" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".85" />
      <rect x="47" y="76" width="26" height="8" rx="3" fill="url(#xb-m)" />
      <rect x="48" y="85" width="24" height="8" rx="3" fill="url(#xb-m)" />
      <rect x="51" y="94" width="18" height="7" rx="3" fill="url(#xb-m)" />
      <path d="M56 101h8l-2 5h-4z" fill="#5d636b" />
    </svg>
  ),
  people: (
    <svg viewBox="0 0 120 120">
      <defs>
        <radialGradient id="xp-h" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#bfe2c4" /><stop offset=".6" stopColor="#6fae7c" /><stop offset="1" stopColor="#3f7a50" /></radialGradient>
        <linearGradient id="xp-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8cc49a" /><stop offset="1" stopColor="#3d7a4f" /></linearGradient>
      </defs>
      <ellipse cx="60" cy="108" rx="44" ry="6" fill="#0b1913" opacity=".12" />
      <g opacity=".9"><circle cx="28" cy="46" r="13" fill="url(#xp-h)" /><path d="M8 96c0-18 9-30 20-30s20 12 20 30z" fill="url(#xp-b)" /></g>
      <g opacity=".9"><circle cx="92" cy="46" r="13" fill="url(#xp-h)" /><path d="M72 96c0-18 9-30 20-30s20 12 20 30z" fill="url(#xp-b)" /></g>
      <circle cx="60" cy="40" r="16" fill="url(#xp-h)" />
      <path d="M34 104c0-22 11-36 26-36s26 14 26 36z" fill="url(#xp-b)" />
      <path d="M52 32a9 9 0 0 1 7-5" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </svg>
  ),
  laptop: (
    <svg viewBox="0 0 120 120">
      <defs>
        <linearGradient id="xl-s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a4250" /><stop offset="1" stopColor="#12161c" /></linearGradient>
        <linearGradient id="xl-b" x1="0" x2="1"><stop offset="0" stopColor="#b9bec6" /><stop offset=".5" stopColor="#eef0f3" /><stop offset="1" stopColor="#a3a9b2" /></linearGradient>
      </defs>
      <ellipse cx="60" cy="104" rx="46" ry="6" fill="#0b1913" opacity=".14" />
      <g transform="skewY(-8) translate(0 14)">
        <rect x="24" y="22" width="76" height="52" rx="5" fill="#c9cdd4" />
        <rect x="28" y="26" width="68" height="44" rx="3" fill="url(#xl-s)" />
        <path d="M52 42l-8 6 8 6M72 42l8 6-8 6M65 38l-6 20" stroke="#7fb6ff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 78h96l-8 10H22z" fill="url(#xl-b)" />
        <rect x="50" y="78" width="24" height="3" rx="1.5" fill="#8a9099" />
      </g>
    </svg>
  ),
  megaphone: (
    <svg viewBox="0 0 120 120">
      <defs>
        <linearGradient id="xm-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c6b6ff" /><stop offset=".5" stopColor="#8b6cff" /><stop offset="1" stopColor="#5a3fd6" /></linearGradient>
        <radialGradient id="xm-m" cx=".4" cy=".4" r=".7"><stop offset="0" stopColor="#eae4ff" /><stop offset="1" stopColor="#9c86ff" /></radialGradient>
      </defs>
      <g stroke="#8b6cff" strokeWidth="4" strokeLinecap="round"><path d="M98 22l8-8M102 40h10M96 58l8 6" /></g>
      <ellipse cx="60" cy="108" rx="34" ry="5" fill="#0b1913" opacity=".12" />
      <path d="M22 54l50-28v64L22 72z" fill="url(#xm-c)" />
      <ellipse cx="72" cy="58" rx="10" ry="32" fill="url(#xm-m)" />
      <rect x="12" y="52" width="16" height="22" rx="6" fill="#6b52e0" />
      <path d="M30 74l6 22h10l-4-20z" fill="#5a3fd6" />
      <path d="M30 56l36-20" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".5" />
    </svg>
  ),
  watch: (
    <svg viewBox="0 0 120 120">
      <defs>
        <linearGradient id="xw-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9fd0a8" /><stop offset=".5" stopColor="#4f8f61" /><stop offset="1" stopColor="#2c5e3c" /></linearGradient>
        <radialGradient id="xw-f" cx=".4" cy=".35" r=".75"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#efe9da" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="110" rx="36" ry="5" fill="#0b1913" opacity=".14" />
      <rect x="52" y="6" width="16" height="10" rx="3" fill="#4f8f61" />
      <rect x="56" y="14" width="8" height="8" fill="#3d7a4f" />
      <rect x="86" y="20" width="10" height="8" rx="3" transform="rotate(40 91 24)" fill="#4f8f61" />
      <circle cx="60" cy="64" r="42" fill="url(#xw-r)" />
      <circle cx="60" cy="64" r="33" fill="url(#xw-f)" />
      <g stroke="#2c3a30" strokeWidth="3" strokeLinecap="round"><path d="M60 35v5M60 88v5M31 64h5M84 64h5" /></g>
      <path d="M60 64V46M60 64l12 8" stroke="#2c3a30" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="60" cy="64" r="3.5" fill="#ff851b" />
      <path d="M38 46a28 28 0 0 1 14-12" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".8" />
    </svg>
  ),
};

/** The big bulb on its pedestal: separate layers at different depths, tilted by the pointer. */
function Stage() {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${-24 + x * 26}deg`);
    el.style.setProperty('--rx', `${-16 - y * 14}deg`);
  };
  const leave = () => {
    ref.current?.style.setProperty('--ry', '-24deg');
    ref.current?.style.setProperty('--rx', '-16deg');
  };
  return (
    <div className="xp-stage" ref={ref} onPointerMove={move} onPointerLeave={leave} aria-hidden>
      <span className="xp-bulb-glow" />
      <div className="xp-rig">
        <span className="xp-ring xp-ring--a" />
        <span className="xp-ring xp-ring--b" />
        {/* pedestal: two stacked blocks + a glass panel, each a real 3D box face */}
        <div className="xp-block xp-block--lo">
          <i className="f-top" />
          <i className="f-front" />
          <i className="f-side" />
        </div>
        <div className="xp-block xp-block--hi">
          <i className="f-top" />
          <i className="f-front" />
          <i className="f-side" />
        </div>
        <div className="xp-panel" />
        <div className="xp-bulb">
          <svg viewBox="0 0 200 240">
            <defs>
              <radialGradient id="xs-glass" cx=".38" cy=".32" r=".8">
                <stop offset="0" stopColor="#fff7d6" />
                <stop offset=".35" stopColor="#ffd06a" />
                <stop offset=".75" stopColor="#ff9a2e" />
                <stop offset="1" stopColor="#e86f0c" />
              </radialGradient>
              <linearGradient id="xs-metal" x1="0" x2="1">
                <stop offset="0" stopColor="#8d9299" />
                <stop offset=".4" stopColor="#f4f5f7" />
                <stop offset=".7" stopColor="#c3c7cd" />
                <stop offset="1" stopColor="#6f757d" />
              </linearGradient>
            </defs>
            <path d="M100 8a72 72 0 0 0-42 130c9 7 12 15 12 25h60c0-10 3-18 12-25A72 72 0 0 0 100 8z" fill="url(#xs-glass)" />
            <path d="M84 160v-44c0-10 8-18 16-18s16 8 16 18v44" stroke="#fff3d0" strokeWidth="4" fill="none" opacity=".9" />
            <path d="M84 118c-10 0-14-14-4-18s12 10 20 10 10-14 20-10-2 18-6 18" stroke="#fff8e0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M56 58c6-20 22-32 40-34" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity=".75" />
            <ellipse cx="62" cy="88" rx="6" ry="12" fill="#fff" opacity=".35" />
            <rect x="68" y="162" width="64" height="16" rx="6" fill="url(#xs-metal)" />
            <rect x="70" y="180" width="60" height="16" rx="6" fill="url(#xs-metal)" />
            <rect x="74" y="198" width="52" height="14" rx="6" fill="url(#xs-metal)" />
            <path d="M86 212h28l-6 14H92z" fill="#4c5158" />
          </svg>
        </div>
        <span className="xp-ray xp-ray--1" />
        <span className="xp-ray xp-ray--2" />
        <span className="xp-ray xp-ray--3" />
      </div>
    </div>
  );
}

/** One card that tilts toward the pointer; its object floats forward. */
function Card({ i, n, name, text, kind }: { i: number; n: number; name: string; text: string; kind: Kind }) {
  const ref = useRef<HTMLElement>(null);
  const move = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--cx', `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`);
    el.style.setProperty('--cy', `${-((e.clientY - r.top) / r.height - 0.5) * 10}deg`);
    el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  const leave = () => {
    ref.current?.style.setProperty('--cx', '0deg');
    ref.current?.style.setProperty('--cy', '0deg');
  };
  return (
    <article ref={ref} className="xp-card" style={{ '--tint': TINT[kind], '--d': `${i * 0.07}s` } as CSSProperties} onPointerMove={move} onPointerLeave={leave}>
      <div className="xp-card-body">
        <span className="xp-num">
          {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
        </span>
        <h3 className="xp-name">{name}</h3>
        {text && <p className="xp-text">{text}</p>}
        <span className="xp-go" aria-hidden>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <div className={`xp-art xp-art--${kind}`} aria-hidden>
        {ART[kind]}
      </div>
    </article>
  );
}

export default function Experience() {
  const { current } = useSite();
  const d = filledDetails(current);
  const items = (d.challenges ?? []).filter((c) => c.name?.trim());
  if (!items.length) return null;
  const tag = d.challengeTag?.trim() || 'The experience';
  const title = d.challengeTitle?.trim() || 'More than a competition. A test of *what you can do.*';
  const intro = d.challengeIntro?.trim();
  return (
    <section id="challenges" className="xp">
      <span className="xp-corner" aria-hidden />
      <span className="xp-blob" aria-hidden />
      <span className="xp-arc" aria-hidden />
      <div className="wrap xp-in">
        <div className="xp-head">
          <div>
            <p className="xp-pill">
              <i />
              {tag}
            </p>
            <h2 className="xp-title">
              <Title text={title} />
            </h2>
            {intro && <p className="xp-lead">{intro}</p>}
          </div>
          <Stage />
        </div>
        <div className="xp-grid">
          {items.map((c, i) => (
            <Card key={i} i={i} n={items.length} name={c.name} text={c.text} kind={kindFor(c.name, i)} />
          ))}
        </div>
      </div>
    </section>
  );
}
