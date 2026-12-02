import { useMemo, useState } from 'react';
import type { Edition, Registration } from '../../lib/types';
import { deleteRow, ErrorLine, Panel, useTable } from './kit';
import { supabase } from '../../lib/supabase';
import EmailAlert from './EmailAlert';
import LeaderConfirm from './LeaderConfirm';

function toCsv(rows: Registration[], editions: Edition[]) {
  const maxM = Math.max(1, ...rows.map((r) => r.members.length));
  const head = [
    'Submitted',
    'Edition',
    'Type',
    'Team',
    'School',
    'School address',
    'School email',
    'School phone',
    'Teacher / coordinator',
    'Coordinator email',
    'Coordinator phone',
    'Guardian',
    'Guardian phone',
    'Heard about us',
    'Needs members',
  ];
  for (let i = 1; i <= maxM; i++) head.push(`S${i} name`, `S${i} grade`, `S${i} school`, `S${i} email`, `S${i} phone`);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) => {
    const cells: unknown[] = [
      r.created_at ? new Date(r.created_at).toLocaleString('en-GB') : '',
      editions.find((e) => e.id === r.edition_id)?.title ?? '',
      r.team_type === 'solo' ? 'Solo' : r.team_type === 'independent' ? 'Independent' : 'School',
      r.team_name,
      r.school,
      r.school_address ?? r.district,
      r.school_email,
      r.school_phone,
      r.coordinator_name,
      r.coordinator_email,
      r.coordinator_phone,
      r.guardian_name,
      r.guardian_phone,
      r.heard_from,
      r.needs_members == null ? '' : r.needs_members ? 'Yes' : 'No',
    ];
    for (let i = 0; i < maxM; i++) {
      const m = r.members[i];
      cells.push(m?.name ?? '', m?.grade ?? '', m?.school ?? (m ? r.school : ''), m?.email ?? '', m?.phone ?? '');
    }
    return cells.map(esc).join(',');
  });
  // BOM so Excel opens UTF-8 (Nepali names) correctly
  return '\uFEFF' + [head.map(esc).join(','), ...lines].join('\r\n');
}

export default function RegistrationsAdmin() {
  const { rows, refresh, error } = useTable<Registration>('registrations', 'created_at');
  const { rows: editions } = useTable<Edition>('editions', 'number');
  const [filter, setFilter] = useState('all');
  const [type, setType] = useState<'all' | 'school' | 'independent' | 'solo'>('all');
  // solo applicants ticked for "Form a team"
  const [picked, setPicked] = useState<string[]>([]);
  const [teamName, setTeamName] = useState('');
  const [forming, setForming] = useState(false);
  const soloCount = rows.filter((r) => r.team_type === 'solo').length;
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const shown = useMemo(
    () =>
      rows
        .filter((r) => filter === 'all' || r.edition_id === filter)
        .filter((r) => type === 'all' || (r.team_type ?? 'school') === type)
        .filter((r) => {
          if (!q) return true;
          const s = `${r.team_name} ${r.school ?? ''} ${r.coordinator_name ?? ''} ${r.guardian_name ?? ''} ${r.members.map((m) => `${m.name} ${m.email} ${m.phone} ${m.school ?? ''}`).join(' ')}`.toLowerCase();
          return s.includes(q.toLowerCase());
        })
        .reverse(),
    [rows, filter, type, q],
  );
  const people = shown.reduce((n, r) => n + r.members.length, 0);
  const solos = shown.filter((r) => r.team_type === 'solo').length;
  const pickedRows = rows.filter((r) => picked.includes(r.id!));
  const pickedEditions = new Set(pickedRows.map((r) => r.edition_id));

  const formTeam = async () => {
    if (pickedRows.length < 2) return setMsg('Tick at least two solo applicants.');
    if (pickedEditions.size > 1) return setMsg('Pick solo applicants from the same edition.');
    if (teamName.trim().length < 2) return setMsg('Give the new team a name.');
    if (!confirm(`Make “${teamName.trim()}” from ${pickedRows.map((r) => r.members[0]?.name).join(', ')}? Their solo entries become one team.`)) return;
    setForming(true);
    setMsg(null);
    const { error: e } = await supabase!.rpc('form_team', { p_ids: picked, p_name: teamName.trim() });
    setForming(false);
    if (e) return setMsg(/team_name_taken/.test(e.message) ? 'That team name is already taken in this edition.' : e.message);
    setPicked([]);
    setTeamName('');
    setType('all');
    refresh();
    setMsg(null);
  };

  const download = () => {
    const blob = new Blob([toCsv(shown, editions)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Panel
      title={`Registrations · ${shown.length - solos} teams${solos ? ` · ${solos} solo` : ''} · ${people} people`}
      action={
        <button className="btn btn-primary h-10 px-4 text-[14px]" onClick={download} disabled={!shown.length}>
          Export for Excel
        </button>
      }
    >
      <EmailAlert settingKey="registrationEmail" kind="registration" label="Email me each new registration" />
      <LeaderConfirm />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <select className="field h-11 sm:max-w-[220px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All editions</option>
          {editions.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </select>
 <select className="field h-11 sm:max-w-[220px]" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
          <option value="all">All team types</option>
          <option value="school">School teams</option>
          <option value="independent">Independent teams</option>
          <option value="solo">Solo applicants ({soloCount})</option>
        </select>
        <input className="field h-11" placeholder="Search team, school, name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {(type === 'solo' || picked.length > 0) && (
        <div className="mb-4 rounded-xl border border-accent/40 bg-accent/[0.06] p-4">
          <p className="text-[15px] font-medium">Form a team from solo applicants</p>
          <p className="mt-1 text-[13px] text-muted">
            Tick the solo applicants to put together (two or more), give the team a name, and press Form team. Their solo entries become one independent team; each student keeps their own school and guardian.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input className="field h-11" placeholder="New team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            <button className="btn btn-primary h-11 shrink-0 px-5 text-[14px]" onClick={formTeam} disabled={forming || picked.length < 2}>
              {forming ? 'Forming…' : `Form team${picked.length ? ` (${picked.length})` : ''}`}
            </button>
            {picked.length > 0 && (
              <button className="btn btn-ghost h-11 shrink-0 px-4 text-[14px]" onClick={() => setPicked([])}>
                Clear
              </button>
            )}
          </div>
          {pickedRows.length > 0 && <p className="mt-2 text-[13px]">Picked: {pickedRows.map((r) => `${r.members[0]?.name} (${r.members[0]?.grade}${r.members[0]?.school ? `, ${r.members[0].school}` : ''})`).join(' · ')}</p>}
        </div>
      )}
      <ErrorLine msg={error || msg} />
      <div className="-mx-5 overflow-x-auto md:-mx-6">
        <table className="w-full min-w-[900px] text-left text-[14px]">
          <thead className="text-muted">
            <tr className="border-b border-line">
              {['Team', 'School / contact', 'Students', 'Submitted', ''].map((h) => (
                <th key={h} className="px-5 py-3 font-normal md:px-6">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-b border-line align-top">
                <td className="px-5 py-3 md:px-6">
                  {r.team_type === 'solo' ? (
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 accent-[var(--accent)]"
                        checked={picked.includes(r.id!)}
                        onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r.id!] : p.filter((x) => x !== r.id)))}
                        aria-label={`Pick ${r.members[0]?.name}`}
                      />
                      <span>
                        <span className="font-medium">{r.members[0]?.name}</span>
                        <span className="mt-1 block w-fit rounded-full border border-[#7cc4ff]/50 px-2 py-0.5 text-[11px] text-[#9fd3ff]">Solo · needs a team</span>
                      </span>
                    </label>
                  ) : (
                    <>
                      <span className="font-medium">{r.team_name}</span>
                      <span className={`mt-1 block w-fit rounded-full border px-2 py-0.5 text-[11px] ${r.team_type === 'independent' ? 'border-[#ffcf5a]/40 text-[#ffd77a]' : 'border-accent/40 text-accent'}`}>
                        {r.team_type === 'independent' ? 'Independent' : 'School'}
                      </span>
                    </>
                  )}
                </td>
                <td className="px-5 py-3 md:px-6">
                  {r.team_type !== 'school' && r.team_type ? (
                    <>
                      <span className="text-muted">Guardian</span> {r.guardian_name}
                      {r.guardian_phone && (
                        <a className="block text-muted hover:text-ink" href={`tel:${r.guardian_phone.replace(/\s/g, '')}`}>
                          {r.guardian_phone}
                        </a>
                      )}
                      {r.heard_from && <div className="text-[12px] text-muted">Heard via {r.heard_from.toLowerCase()}</div>}
                    </>
                  ) : (
                    <>
                      {r.school}
                      <div className="text-muted">{r.school_address ?? r.district}</div>
                      {(r.school_email || r.school_phone) && (
                        <div className="text-[12px] text-muted">
                          {r.school_email} {r.school_phone && `· ${r.school_phone}`}
                        </div>
                      )}
                      {r.coordinator_name && (
                        <div className="mt-1.5">
                          <span className="text-muted">Teacher</span> {r.coordinator_name}
                          <div className="text-[12px] text-muted">
                            {r.coordinator_email} {r.coordinator_phone && `· ${r.coordinator_phone}`}
                          </div>
                        </div>
                      )}
                      {!r.coordinator_name && r.guardian_name && (
                        <div className="mt-1.5 text-[12px] text-muted">
                          Guardian {r.guardian_name} {r.guardian_phone && `· ${r.guardian_phone}`}
                        </div>
                      )}
                    </>
                  )}
                </td>
                <td className="px-5 py-3 md:px-6">
                  {r.members.map((m, i) => (
                    <div key={i} className="py-0.5">
                      {m.name}
                      {i === 0 && r.team_type !== 'solo' && <span className="ml-1 text-[11px] text-accent">lead</span>} <span className="text-muted">· {m.grade}</span>
                      <div className="text-[12px] text-muted">
                        {m.email} · {m.phone}
                        {m.school ? ` · ${m.school}` : ''}
                      </div>
                      {r.team_type !== 'solo' && (m as { guardian_name?: string }).guardian_name && (
                        <div className="text-[12px] text-muted">
                          Guardian {(m as { guardian_name?: string }).guardian_name} · {(m as { guardian_phone?: string }).guardian_phone}
                        </div>
                      )}
                    </div>
                  ))}
                </td>
                <td className="px-5 py-3 text-muted md:px-6">{r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : ''}</td>
                <td className="px-5 py-3 md:px-6">
                  <button
                    className="text-muted hover:text-ink"
                    onClick={async () => {
                      if (!confirm(`Delete the registration for ${r.team_name}? This can’t be undone.`)) return;
                      try {
                        await deleteRow('registrations', r.id!);
                        refresh();
                      } catch (x) {
                        setMsg((x as Error).message);
                      }
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-muted">
                  No registrations yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
