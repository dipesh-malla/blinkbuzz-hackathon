import { useSite } from '../lib/store';
import { formatDate } from '../lib/data';

/**
 * Key dates as a 3D timeline picture (public/key-dates-timeline.webp, 12 blocks on a rising arrow).
 * The labels, NEXT ring, cards and days-left are drawn on top from Admin → Event page → Key dates:
 * the picture's blocks 1, 9, 10, 11 and 12 carry the five key dates; blocks 2–8 are the weeks after the first.
 * Phones (and any timeline that isn't exactly five dates) get a vertical list instead.
 */

const IMG_W = 1402;
const IMG_H = 768;
/** front-face label position + font size of each of the 12 blocks in the picture */
const BLOCKS: [number, number, number][] = [
  [228, 528, 17], [356, 534, 17], [386, 446, 13], [548, 497, 17], [586, 414, 13], [580, 336, 13],
  [741, 384, 17], [780, 306, 13], [868, 318, 16], [728, 232, 14], [901, 218, 16], [1003, 168, 15],
];
/** stacked blocks: most of their front is hidden, so they show the day only */
const DAY_ONLY = new Set([3, 5, 8]);
const KEY_BLOCKS = [1, 9, 10, 11, 12];
/** top-face centre of each key block, and where its label sits */
const TOP: Record<number, [number, number]> = { 1: [226, 476], 9: [868, 262], 10: [740, 184], 11: [900, 166], 12: [995, 112] };
const CALL: Record<number, [number, number]> = { 1: [120, 660], 9: [720, 560], 10: [560, 80], 11: [1168, 250], 12: [1080, 40] };
const COLOR: Record<number, string> = { 1: '#5fd3a6', 9: '#f3e3b5', 10: '#ffd36b', 11: '#ffb347', 12: '#ff8a00' };

const isISO = (s: string) => /^\d{4}-\d{2}-\d{2}/.test(s);
const today = () => new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' }));
const daysTo = (iso: string) => Math.round((new Date(iso.slice(0, 10)).getTime() - today().getTime()) / 86400000);
const short = (d: Date, dayOnly = false) =>
  dayOnly ? String(d.getUTCDate()) : `${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }).toUpperCase()} ${d.getUTCDate()}`;
/** "Registration closes (8 Magh 2083)" → ["Registration closes", "8 Magh 2083"] */
const split = (label: string) => {
  const m = label.match(/^(.*?)\s*\((.*)\)\s*$/);
  return m ? [m[1], m[2]] : [label, ''];
};

export default function KeyDatesTimeline() {
  const { current: e } = useSite();
  const items = (e?.timeline ?? []).filter((t) => t.label?.trim());
  if (!items.length) return null;

  const nextIdx = items.findIndex((t) => isISO(t.date) && daysTo(t.date) >= 0);
  const next = nextIdx >= 0 ? items[nextIdx] : null;
  const nextDays = next ? daysTo(next.date) : null;
  const fits = items.length === 5;

  // labels for all 12 blocks
  const labels: string[] = Array(12).fill('');
  if (fits) {
    items.forEach((t, k) => {
      const b = KEY_BLOCKS[k];
      labels[b - 1] = isISO(t.date) ? short(new Date(t.date.slice(0, 10)), DAY_ONLY.has(b)) : split(t.label)[0].split(' ')[0].toUpperCase().slice(0, 7);
    });
    if (isISO(items[0].date)) {
      const start = new Date(items[0].date.slice(0, 10));
      for (let i = 1; i <= 7; i++) {
        const d = new Date(start.getTime() + i * 7 * 86400000);
        labels[i] = short(d, DAY_ONLY.has(i + 1));
      }
    }
  }

  const head = (
    <div className="kd-left">
      <p className="kd-label">Key dates</p>
      <svg className="kd-cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
        <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M7.5 13.5h1M11.5 13.5h1M15.5 13.5h1M7.5 16.5h1M11.5 16.5h1" />
      </svg>
      <h2 className="kd-title">
        Mark the
        <br />
        <span className="kd-hl">calendar.</span>
      </h2>
      <svg className="kd-swoosh" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden>
        <path d="M4 12 C 80 2, 200 2, 296 9" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
      <p className="kd-lead">Every date in one place, from the day applications open to the report after the event.</p>
    </div>
  );

  const pill = next && nextDays !== null && (
    <span className="kd-pill">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      Next: {split(next.label)[0]} {nextDays === 0 ? <b>today</b> : <>in <b>{nextDays} days</b></>}
    </span>
  );

  // phones, or a timeline the picture can't hold: a vertical list
  const list = (
    <ol className={`kd-list ${fits ? 'kd-list--phone' : ''}`}>
      {items.map((t, i) => {
        const [title, sub] = split(t.label);
        const past = isISO(t.date) && daysTo(t.date) < 0;
        return (
          <li key={i} className={`kd-li ${i === nextIdx ? 'is-next' : ''} ${past ? 'is-past' : ''}`}>
            <span className="kd-node" aria-hidden />
            <div className="kd-li-card">
              <div className="kd-li-top">
                <span className="kd-num">{String(i + 1).padStart(2, '0')}</span>
                {i === nextIdx && <span className="kd-badge">NEXT</span>}
              </div>
              <p className="kd-li-date">{isISO(t.date) ? formatDate(t.date) : t.date}</p>
              <p className="kd-li-title">{title}</p>
              {(sub || (i === nextIdx && nextDays !== null)) && (
                <p className="kd-li-sub">
                  {sub}
                  {i === nextIdx && nextDays !== null && <b>{sub ? ' · ' : ''}{nextDays} days left</b>}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );

  return (
    <section id="dates" className="kd" aria-labelledby="kd-title">
      <span className="kd-orbit" aria-hidden />
      <div className="wrap kd-grid">
        <div id="kd-title">{head}</div>
        <div className="kd-right">
          <div className="kd-pill-row">{pill}</div>
          {fits && (
            <div className="kd-art">
              <svg viewBox={`40 0 ${IMG_W - 40} ${IMG_H}`} role="img" aria-label="Key dates timeline">
                <defs>
                  <filter id="kd-blur" x="-80%" y="-80%" width="260%" height="260%">
                    <feGaussianBlur stdDeviation="22" />
                  </filter>
                </defs>
                {nextIdx >= 0 && (
                  <ellipse className="kd-bglow" cx={TOP[KEY_BLOCKS[nextIdx]][0]} cy={TOP[KEY_BLOCKS[nextIdx]][1] + 70} rx="90" ry="140" fill="#ff8a00" filter="url(#kd-blur)" />
                )}
                <image href={`${import.meta.env.BASE_URL}key-dates-timeline.webp`} x="0" y="0" width={IMG_W} height={IMG_H} />
                {BLOCKS.map(([x, y, fs], i) =>
                  labels[i] ? (
                    <text key={i} x={x} y={y} textAnchor="middle" className="kd-blk" fontSize={fs}>
                      {labels[i]}
                    </text>
                  ) : null,
                )}
                <g className="kd-year">
                  <text x="62" y="512" transform="rotate(38 62 512)">
                    {isISO(items[0].date) ? items[0].date.slice(0, 2) : ''}
                  </text>
                  <text x="96" y="548" transform="rotate(38 96 548)">
                    {isISO(items[0].date) ? items[0].date.slice(2, 4) : ''}
                  </text>
                </g>
                <g className="kd-year kd-year--end">
                  {(() => {
                    const last = [...items].reverse().find((t) => isISO(t.date));
                    const y = last ? last.date.slice(0, 4) : '';
                    return (
                      <>
                        <text x="1128" y="415" transform="rotate(38 1128 415)">{y.slice(0, 2)}</text>
                        <text x="1162" y="451" transform="rotate(38 1162 451)">{y.slice(2, 4)}</text>
                      </>
                    );
                  })()}
                </g>
                {/* hover targets on the key blocks */}
                {items.map((t, k) => {
                  const b = KEY_BLOCKS[k];
                  const [tx, ty] = TOP[b];
                  const c = k === nextIdx ? '#ff8a00' : COLOR[b];
                  return (
                    <g key={`h${k}`} className={`kd-hot ${k === nextIdx ? 'is-next' : ''}`} data-k={k} tabIndex={0} aria-label={`${isISO(t.date) ? formatDate(t.date) : t.date}: ${split(t.label)[0]}`}>
                      <ellipse className="kd-glow" cx={tx} cy={ty + 50} rx="80" ry="120" fill={c} filter="url(#kd-blur)" />
                      <ellipse className="kd-ring" cx={tx} cy={ty} rx="58" ry="32" fill="none" stroke="#ff8a00" strokeWidth="3" />
                      <ellipse cx={tx} cy={ty + 14} rx="46" ry="44" fill="transparent" />
                    </g>
                  );
                })}
                {/* key-date labels; the NEXT one is open, the others open on hover */}
                {items.map((t, k) => {
                  const b = KEY_BLOCKS[k];
                  const [dx, dy] = CALL[b];
                  const nx = k === nextIdx;
                  const past = isISO(t.date) && daysTo(t.date) < 0;
                  const c = nx ? '#ff8a00' : COLOR[b];
                  const [title, sub] = split(t.label);
                  const w = nx ? 276 : 250;
                  const h = nx ? 100 : 84;
                  return (
                    <g key={`c${k}`} className={`kd-call ${nx ? 'is-next' : ''} ${past ? 'is-past' : ''}`} data-k={k}>
                      <rect className="kd-card" x={dx - 16} y={dy - 24} width={w} height={h} rx="14" stroke={c} strokeWidth={nx ? 2 : 1.3} />
                      <circle cx={dx} cy={dy} r="8" fill={c} />
                      <text x={dx + 20} y={dy + 7} className="kd-c-date" fontSize={nx ? 22 : 19}>
                        {isISO(t.date) ? formatDate(t.date) : t.date}
                      </text>
                      {nx && (
                        <>
                          <rect x={dx - 16 + w - 70} y={dy - 12} width="56" height="22" rx="11" fill="#ff8a00" />
                          <text x={dx - 16 + w - 42} y={dy + 3} textAnchor="middle" className="kd-c-badge">
                            NEXT
                          </text>
                        </>
                      )}
                      <text x={dx + 20} y={dy + 30} className="kd-c-title">
                        {title}
                      </text>
                      <text x={dx + 20} y={dy + 50} className="kd-c-sub">
                        {sub || (past ? 'Done' : '')}
                        {past && sub ? ' · done' : ''}
                        {nx && nextDays !== null && <tspan className="kd-c-left">{sub ? ' · ' : ''}{nextDays} days left</tspan>}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
          {list}
        </div>
      </div>
    </section>
  );
}
