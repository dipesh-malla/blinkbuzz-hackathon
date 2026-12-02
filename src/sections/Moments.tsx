import { useSite } from '../lib/store';
import { filledDetails } from '../lib/data';

/**
 * Event experience (forest green): an immersive photo collage with short captions
 * (research, building, mentors, presenting). Shows only once at least one real photo
 * is added in Admin → Event page → Event experience photos, so nothing fake is ever published.
 */
export default function Moments() {
  const { current } = useSite();
  const d = filledDetails(current);
  const items = (d.moments ?? []).filter((m) => m.image?.trim());
  if (!items.length) return null;
  const src = (u: string) => (/^https?:/.test(u) ? u : `${import.meta.env.BASE_URL}${u.replace(/^\//, '')}`);
  return (
    <section id="moments" className="mo">
      <div className="wrap">
        <div className="mo-head">
          <p className="kk kk--dark">
            <i aria-hidden />
            {d.momentsTag?.trim() || 'The day itself'}
          </p>
          <h2 data-reveal className="mo-title">
            {d.momentsTitle?.trim() || 'Research. Build. Test. Present.'}
          </h2>
        </div>
        <ul className={`mo-grid mo-grid--${Math.min(items.length, 4)}`}>
          {items.slice(0, 4).map((m, i) => (
            <li key={i} className="mo-tile" data-reveal={i}>
              <img src={src(m.image)} alt={m.alt?.trim() || m.title || 'Event photo'} loading="lazy" decoding="async" />
              {(m.title || m.text) && (
                <div className="mo-cap">
                  {m.title && <b>{m.title}</b>}
                  {m.text && <span>{m.text}</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
