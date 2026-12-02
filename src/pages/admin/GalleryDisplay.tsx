import { useEffect, useState } from 'react';
import { CURVE_PRESETS, type CurvePreset } from '../../components/CurvedGallery';
import { settingOn, useSite } from '../../lib/store';
import { ErrorLine, Pill, saveSettings, Toggle } from './kit';

/** A tiny drawing of a perspective, so admins can see the difference before choosing. */
function PresetSketch({ p }: { p: CurvePreset }) {
  const n = 7;
  const w = 19 * (p.ratio >= 1 ? 1.15 : 0.95) * (0.75 + p.size * 1.6);
  const h = w / p.ratio;
  return (
    <svg viewBox="0 0 160 70" className="h-20 w-full" aria-hidden>
      {Array.from({ length: n }, (_, k) => {
        const i = k - (n - 1) / 2;
        const t = i / ((n - 1) / 2);
        const depth = p.shape === 'concave' ? 1 + p.curve * 0.5 * t * t : 1 - p.curve * 0.45 * t * t;
        const s = depth * (i === 0 ? 1 + p.focus : 1);
        const cw = w * s;
        const ch = h * s;
        const x = 80 + i * (w * p.spacing + 3) * (1 - Math.abs(t) * p.curve * 0.12);
        const y = 35;
        return (
          <rect
            key={k}
            x={x - cw / 2}
            y={y - ch / 2}
            width={cw}
            height={ch}
            rx={2}
            fill={i === 0 ? 'var(--accent)' : 'currentColor'}
            fillOpacity={i === 0 ? 0.85 : 0.18 + (1 - Math.abs(t)) * 0.35}
          />
        );
      })}
      {p.arcs && (
        <>
          <path d="M8 12 Q80 2 152 12" fill="none" stroke="currentColor" strokeOpacity="0.25" />
          <path d="M8 58 Q80 68 152 58" fill="none" stroke="currentColor" strokeOpacity="0.25" />
        </>
      )}
    </svg>
  );
}

/** Admin → Gallery: whether the gallery shows on the home page, and how it looks. Saves as you click. */
export default function GalleryDisplay({ photoCount }: { photoCount: number }) {
  const { settings, reload } = useSite();
  const [show, setShow] = useState(true);
  const [style, setStyle] = useState('classic');
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setShow(settingOn(settings.showGallery));
    setStyle(settings.galleryStyle || 'classic');
  }, [settings.showGallery, settings.galleryStyle]);

  const save = async (key: string, value: string, note: string) => {
    setErr(null);
    setSaving(key);
    try {
      await saveSettings({ [key]: value });
      setSaved(note);
      reload();
      setTimeout(() => setSaved((s) => (s === note ? null : s)), 2500);
    } catch (e) {
      setErr((e as Error).message);
      // put the switch back if saving failed
      setShow(settingOn(settings.showGallery));
      setStyle(settings.galleryStyle || 'classic');
    } finally {
      setSaving(null);
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-6">
        <div className="flex items-center gap-3">
          <h2 className="text-[20px] font-medium tracking-[-0.015em]">Gallery on the home page</h2>
          {show ? <Pill tone="on">● Visible</Pill> : <Pill tone="off">Hidden</Pill>}
        </div>
        <span className="text-[13px] text-muted" aria-live="polite">
          {saving ? 'Saving…' : saved ? `✓ ${saved}` : 'Changes save automatically'}
        </span>
      </header>

      <div className="space-y-6 p-5 md:p-6">
        <ErrorLine msg={err} />
        <div className="rounded-xl border border-line bg-bg/40 p-4">
          <Toggle
            on={show}
            disabled={saving === 'showGallery'}
            onChange={(v) => {
              setShow(v);
              save('showGallery', String(v), v ? 'Gallery is visible' : 'Gallery is hidden');
            }}
            title="Show the gallery section"
            hint={
              show
                ? `Visitors see the gallery and its “Gallery” menu link.${photoCount < 5 ? ' With fewer than 5 photos, artwork fills the empty spots.' : ''}`
                : 'Hidden from the home page and the menu. Your photos and videos stay saved below.'
            }
          />
        </div>

        <div className={show ? '' : 'pointer-events-none opacity-50'} aria-disabled={!show}>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[15px] font-medium">Default perspective</p>
              <p className="text-[13px] text-muted">How the curved gallery first appears. Visitors can still switch.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Default perspective">
            {CURVE_PRESETS.map((p, i) => {
              const on = style === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    if (on) return;
                    setStyle(p.id);
                    save('galleryStyle', p.id, `${p.label} is the default`);
                  }}
                  className={`group rounded-xl border p-3 text-left text-muted transition-colors ${on ? 'border-accent bg-accent/5 text-ink' : 'border-line bg-bg/40 hover:border-ink/40 hover:text-ink'}`}
                >
                  <PresetSketch p={p} />
                  <span className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-ink">{p.label}</span>
                    <span className="font-mono text-[11px] text-muted">{on ? 'Default' : String(i + 1).padStart(2, '0')}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
