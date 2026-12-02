import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { parseOpenSlots, settingOn, useSite } from '../../lib/store';
import type { OpenSlot, SponsorTier } from '../../lib/types';
import { tierLabel } from '../../sections/Sponsors';
import { ErrorLine, Panel, Toggle } from './kit';

const SLOT_TIERS: SponsorTier[] = ['title', 'powered', 'gold', 'sponsor', 'partner', 'community'];

/** How sponsors appear on the home page: the "Your logo here" cards and the two rotating rings. */
export default function SponsorDisplay() {
  const { settings, reload } = useSite();
  const [slots, setSlots] = useState<OpenSlot[]>([]);
  const [ringA, setRingA] = useState(true);
  const [ringB, setRingB] = useState(true);
  const [labelA, setLabelA] = useState('');
  const [labelB, setLabelB] = useState('');
  const [add, setAdd] = useState<SponsorTier>('gold');
  const [addLabel, setAddLabel] = useState('');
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
      { key: 'openSlots', value: JSON.stringify(slots.map((s) => (s.label?.trim() ? { tier: s.tier, label: s.label.trim() } : { tier: s.tier }))) },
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
          <p className="mb-3 text-[13px] text-muted">
            Each card is an open position. Give it any name (e.g. “Hospitality partner”); the tier sets its colour. When you add a sponsor with the same tier and the same name, it takes the card’s place.
          </p>
          <ul className="space-y-2">
            {slots.map((slot, i) => (
              <li key={`${slot.tier}-${i}`} className="flex items-center gap-2 rounded-xl border border-line bg-bg/40 py-1.5 pl-3 pr-1.5">
                <span className="font-mono text-[12px] text-muted">{String(i + 1).padStart(2, '0')}</span>
                <input
                  className="field h-9 min-w-0 flex-1 px-2.5 text-[14px]"
                  value={slot.label ?? ''}
                  placeholder={tierLabel[slot.tier]}
                  maxLength={40}
                  aria-label={`Name of card ${i + 1}`}
                  onChange={(e) => {
                    setSlots(slots.map((s, k) => (k === i ? { ...s, label: e.target.value } : s)));
                    touch();
                  }}
                />
                <select
                  className="field h-9 w-[132px] shrink-0 px-2 text-[13px]"
                  value={slot.tier}
                  aria-label={`Tier of card ${i + 1}`}
                  onChange={(e) => {
                    setSlots(slots.map((s, k) => (k === i ? { ...s, tier: e.target.value as SponsorTier } : s)));
                    touch();
                  }}
                >
                  {SLOT_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {tierLabel[t]}
                    </option>
                  ))}
                </select>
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
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input className="field h-10 min-w-0 flex-1" placeholder={`Card name (default: ${tierLabel[add]})`} maxLength={40} value={addLabel} onChange={(e) => setAddLabel(e.target.value)} />
            <select className="field h-10 sm:w-[160px]" value={add} onChange={(e) => setAdd(e.target.value as SponsorTier)} aria-label="Tier">
              {SLOT_TIERS.map((t) => (
                <option key={t} value={t}>
                  {tierLabel[t]}
                </option>
              ))}
            </select>
            <button
              className="btn btn-ghost h-10 shrink-0 px-4 text-[14px]"
              onClick={() => {
                setSlots([...slots, addLabel.trim() ? { tier: add, label: addLabel.trim() } : { tier: add }]);
                setAddLabel('');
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
            <div key={title} className="rounded-xl border border-line bg-bg/40 p-4">
              <Toggle
                on={on}
                title={`Show the ${title.toLowerCase()}`}
                hint={note}
                onChange={(v) => {
                  setOn(v);
                  touch();
                }}
              />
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
