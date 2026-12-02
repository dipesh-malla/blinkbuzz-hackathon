import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { parseOpenSlots, settingOn, useSite } from '../../lib/store';
import type { SponsorTier } from '../../lib/types';
import { tierLabel } from '../../sections/Sponsors';
import { ErrorLine, Panel } from './kit';

const SLOT_TIERS: SponsorTier[] = ['title', 'powered', 'gold', 'sponsor', 'partner', 'community'];

/** How sponsors appear on the home page: the "Your logo here" cards and the two rotating rings. */
export default function SponsorDisplay() {
  const { settings, reload } = useSite();
  const [slots, setSlots] = useState<SponsorTier[]>([]);
  const [ringA, setRingA] = useState(true);
  const [ringB, setRingB] = useState(true);
  const [labelA, setLabelA] = useState('');
  const [labelB, setLabelB] = useState('');
  const [add, setAdd] = useState<SponsorTier>('gold');
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setSlots(parseOpenSlots(settings.openSlots));
    setRingA(settingOn(settings.showSponsorRing));
    setRingB(settingOn(settings.showPartnerRing));
    setLabelA(settings.sponsorRingLabel ?? '');
    setLabelB(settings.partnerRingLabel ?? 'Industry & community partners');
    setDirty(false);
  }, [settings]);

  const touch = () => {
    setDirty(true);
    setMsg(null);
  };

  const save = async () => {
    setErr(null);
    const rows = [
      { key: 'openSlots', value: JSON.stringify(slots) },
      { key: 'showSponsorRing', value: String(ringA) },
      { key: 'showPartnerRing', value: String(ringB) },
      { key: 'sponsorRingLabel', value: labelA.trim() },
      { key: 'partnerRingLabel', value: labelB.trim() },
    ];
    const { error } = await supabase!.from('settings').upsert(rows);
    if (error) return setErr(error.message);
    setDirty(false);
    setMsg('Saved. Live on the home page.');
    reload();
  };

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= slots.length) return;
    const next = [...slots];
    [next[i], next[j]] = [next[j], next[i]];
    setSlots(next);
    touch();
  };

  return (
    <Panel
      title="On the home page"
      action={
        <button className="btn btn-primary h-10 px-4 text-[14px]" onClick={save} disabled={!dirty}>
          Save display
        </button>
      }
    >
      <ErrorLine msg={err} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <p className="label">“Your logo here” cards in the top slider</p>
          <p className="mb-3 text-[13px] text-muted">Each card is an open position. When you add a sponsor with that tier, it takes the card’s place automatically.</p>
          <ul className="space-y-2">
            {slots.map((t, i) => (
              <li key={`${t}-${i}`} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
                <span className="font-mono text-[12px] text-muted">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex-1 text-[14px]">{tierLabel[t]}</span>
                <button className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:text-ink disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                  ↑
                </button>
                <button className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:text-ink disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === slots.length - 1} aria-label="Move down">
                  ↓
                </button>
                <button
                  className="rounded-lg px-2 py-1 text-[13px] text-muted hover:text-[#ff6b6b]"
                  onClick={() => {
                    setSlots(slots.filter((_, k) => k !== i));
                    touch();
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
            {!slots.length && <li className="rounded-xl border border-dashed border-line px-3 py-3 text-[13px] text-muted">No open cards. The slider shows only your real title, powered-by and gold sponsors (and hides if there are none).</li>}
          </ul>
          <div className="mt-3 flex gap-2">
            <select className="field h-10" value={add} onChange={(e) => setAdd(e.target.value as SponsorTier)}>
              {SLOT_TIERS.map((t) => (
                <option key={t} value={t}>
                  {tierLabel[t]}
                </option>
              ))}
            </select>
            <button
              className="btn btn-ghost h-10 shrink-0 px-4 text-[14px]"
              onClick={() => {
                setSlots([...slots, add]);
                touch();
              }}
            >
              Add card
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {(
            [
              ['Sponsors ring', ringA, setRingA, labelA, setLabelA, 'Sponsors', 'Shows sponsors with the “Sponsor” tier.'],
              ['Partners ring', ringB, setRingB, labelB, setLabelB, 'Industry & community partners', 'Shows “Industry partner” and “Community partner” tiers.'],
            ] as const
          ).map(([title, on, setOn, label, setLabel, def, note]) => (
            <div key={title} className="rounded-xl border border-line p-4">
              <label className="flex items-center justify-between gap-4">
                <span>
                  <span className="block text-[15px] font-medium">Show the {title.toLowerCase()}</span>
                  <span className="block text-[13px] text-muted">{note}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="h-6 w-6 shrink-0 accent-[var(--accent)]"
                  checked={on}
                  onChange={(e) => {
                    setOn(e.target.checked);
                    touch();
                  }}
                />
              </label>
              <label className="mt-3 block">
                <span className="label">Title shown above it</span>
                <input
                  className="field h-10"
                  placeholder={def}
                  maxLength={60}
                  value={label}
                  onChange={(e) => {
                    setLabel(e.target.value);
                    touch();
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </div>
      {msg && <p className="mt-4 text-[14px] text-accent">{msg}</p>}
    </Panel>
  );
}
