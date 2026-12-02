import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Stepper, { Step } from '../components/reactbits/Stepper';
import { Arrow, Fact, useReveal } from '../components/ui';
import { useSite } from '../lib/store';
import { feeLabel, feePolicyText, newId, RegistrationClash, submitRegistration, teamLabel, teamNameAvailable } from '../lib/data';
import { useMediaQuery, usePalette } from '../hooks/usePalette';
import { scrollToEl } from '../hooks/useSmoothScroll';
import type { Member, TeamType } from '../lib/types';

const RegisterTerrain = lazy(() => import('../components/three/RegisterTerrain'));

// Two forms in one: a school / organization team (school + supervising teacher)
// or an independent team (each student's own school + a guardian). 4 steps either way.

const DRAFT_KEY = 'reg-draft-v3';
/** Students 1..N must give an email and mobile; later students may leave them blank. */
const CONTACTS_REQUIRED = 3;
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
// Nepal mobile numbers only: 96/97/98 + 8 digits, optional +977
const isMobile = (s: string) => /^(\+?977[-\s]?)?9[678]\d{8}$/.test(s.replace(/[\s-]/g, ''));
const normPhone = (s: string) => s.replace(/\D/g, '').slice(-10);
const normEmail = (s: string) => s.trim().toLowerCase();

const HEARD = ['Social media', 'Friends', 'School / college', 'Website', 'Other'];

const CONFIRM: Record<TeamType, string[]> = {
  school: [
    'We confirm that all team members are currently students of the registered school.',
    'We agree to follow the event rules and guidelines.',
    'We confirm that the submitted information is accurate.',
  ],
  independent: ['We confirm that all team members are eligible students.', 'We agree to follow the event rules and guidelines.', 'We confirm that the submitted information is accurate.'],
};

type M = Required<Member>;
const emptyMember = (): M => ({ name: '', email: '', phone: '', grade: '', school: '' });

type Draft = {
  team_type: TeamType;
  team_name: string;
  size: number;
  school: string;
  school_address: string;
  school_email: string;
  school_phone: string;
  coordinator_name: string;
  coordinator_email: string;
  coordinator_phone: string;
  members: M[];
  guardian_name: string;
  guardian_phone: string;
  heard_from: string;
  same_school: '' | 'yes' | 'no';
  solo: boolean;
  confirms: boolean[];
};

function Field({ label, error, children, wide }: { label: string; error?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-[13px] text-[#ff6b6b]">{error}</span>}
    </label>
  );
}

export default function Register({ gl }: { gl: boolean }) {
  const sec = useReveal<HTMLElement>();
  const mobileGl = useMediaQuery('(max-width: 767px)');
  const { current: e, contactEmail, brand } = useSite();
  const palette = usePalette();
  const minM = Math.max(1, e?.team_min ?? 3);
  const maxM = Math.max(minM, e?.team_max ?? 4);
  const sizes = Array.from({ length: maxM - minM + 1 }, (_, i) => minM + i);
  const levels = (e?.participant_levels ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

  const [step, setStep] = useState(1);
  // every Continue / Back puts the top of the form back under the menu, so the page doesn't jump around
  const card = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    const el = card.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (Math.abs(top - 96) > 24) scrollToEl(el);
  }, [step]);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  // one id per registration: pressing Submit again after a dropped connection can't create a duplicate
  const regId = useRef<string>(newId());
  const [sendError, setSendError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // problems the database found (name / email / phone already used), keyed by field
  const [serverErr, setServerErr] = useState<Record<string, string>>({});
  const [nameTaken, setNameTaken] = useState(false);

  const [d, setD] = useState<Draft>(() => {
    const base: Draft = {
      team_type: 'school',
      team_name: '',
      size: minM,
      school: '',
      school_address: '',
      school_email: '',
      school_phone: '',
      coordinator_name: '',
      coordinator_email: '',
      coordinator_phone: '',
      members: Array.from({ length: maxM }, emptyMember),
      guardian_name: '',
      guardian_phone: '',
      heard_from: '',
      same_school: '',
      solo: false,
      confirms: [false, false, false],
    };
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      return saved ? { ...base, ...saved, confirms: [false, false, false] } : base;
    } catch {
      return base;
    }
  });
  const school = d.team_type === 'school';
  const size = Math.min(Math.max(d.size, minM), maxM);
  // a solo applicant (independent form, "I'm applying alone") enters only their own details
  const solo = !school && d.solo;
  const members = d.members.slice(0, solo ? 1 : size);

  // keep enough member slots if an admin changes the team size limits
  useEffect(() => {
    setD((p) => (p.members.length >= maxM ? p : { ...p, members: [...p.members, ...Array.from({ length: maxM - p.members.length }, emptyMember)] }));
  }, [maxM]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, confirms: [false, false, false] }));
    } catch {
      /* storage unavailable */
    }
  }, [d]);

  // live "already taken" check for the team name
  useEffect(() => {
    if (!e || d.team_name.trim().length < 2) return setNameTaken(false);
    const t = setTimeout(() => teamNameAvailable(e.id, d.team_name).then((ok) => setNameTaken(!ok)), 450);
    return () => clearTimeout(t);
  }, [d.team_name, e]);

  const errors = useMemo(() => {
    const er: Record<string, string> = {};
    const need = (k: keyof Draft, msg: string) => {
      if (String(d[k] ?? '').trim().length < 2) er[k] = msg;
    };
    const mail = (k: keyof Draft) => {
      if (!isEmail(String(d[k]))) er[k] = 'A valid email address.';
    };
    const mob = (k: keyof Draft) => {
      if (!isMobile(String(d[k]))) er[k] = 'A 10-digit Nepal mobile number (98…, 97… or 96…).';
    };

    if (!solo) {
      need('team_name', 'Give your team a name.');
      if (!er.team_name && nameTaken) er.team_name = 'This team name is already taken. Please choose another.';
    }

    if (school) {
      need('school', 'The school or college name.');
      need('school_address', 'The school’s address.');
      mail('school_email');
      mob('school_phone');
      need('coordinator_name', 'The supervising teacher’s name.');
      mail('coordinator_email');
      mob('coordinator_phone');
    } else {
      need('guardian_name', 'A parent or guardian’s name.');
      mob('guardian_phone');
      if (!d.heard_from) er.heard_from = 'Pick one.';
      if (!solo) {
        if (!d.same_school) er.same_school = 'Pick one.';
        else if (d.same_school === 'yes') need('school', 'The school or college name.');
      }
    }

    const seenEmail = new Map<string, number>();
    const seenPhone = new Map<string, number>();
    members.forEach((m, i) => {
      if (m.name.trim().length < 2) er[`m${i}name`] = 'Full name, please.';
      if (!m.grade.trim()) er[`m${i}grade`] = levels.length ? 'Pick one.' : 'Add the grade or class.';
      if (!school && (solo || d.same_school === 'no') && m.school.trim().length < 2) er[`m${i}school`] = solo ? 'Your school or college.' : 'Their school or college.';
      // the first students must give an email and mobile; the rest may leave them blank
      const must = i < CONTACTS_REQUIRED;
      if (!m.email.trim() && !must) {
        /* optional and empty */
      } else if (!isEmail(m.email)) er[`m${i}email`] = 'A valid email address.';
      else {
        const k = normEmail(m.email);
        if (seenEmail.has(k)) er[`m${i}email`] = `Same email as Student ${seenEmail.get(k)! + 1}. Each student needs their own.`;
        else seenEmail.set(k, i);
      }
      if (!m.phone.trim() && !must) {
        /* optional and empty */
      } else if (!isMobile(m.phone)) er[`m${i}phone`] = 'A 10-digit Nepal mobile number.';
      else {
        const k = normPhone(m.phone);
        if (seenPhone.has(k)) er[`m${i}phone`] = `Same number as Student ${seenPhone.get(k)! + 1}. Each student needs their own.`;
        else seenPhone.set(k, i);
      }
    });

    d.confirms.forEach((c, i) => {
      if (!c) er[`confirm${i}`] = 'Please tick to continue.';
    });
    return { ...er, ...serverErr };
  }, [d, school, solo, members, levels.length, nameTaken, serverErr]);

  // which fields belong to which step
  const stepKeys: Record<number, (k: string) => boolean> = school
    ? {
        1: (k) => k.startsWith('school'),
        2: (k) => k.startsWith('coordinator') || k === 'team_name',
        3: (k) => /^m\d/.test(k),
        4: (k) => k.startsWith('confirm'),
      }
    : {
        1: (k) => k === 'team_name',
        2: (k) => /^m\d/.test(k) || k === 'same_school' || k === 'school',
        3: (k) => k.startsWith('guardian') || k === 'heard_from',
        4: (k) => k.startsWith('confirm'),
      };
  const stepOf = (k: string) => Number(Object.keys(stepKeys).find((s) => stepKeys[Number(s)](k)) ?? 1);
  const stepValid = (s: number) => !Object.keys(errors).some(stepKeys[s]);
  const err = (k: string) => (tried || serverErr[k] ? errors[k] : undefined);

  const set = (patch: Partial<Draft>) => {
    setD((p) => ({ ...p, ...patch }));
    // editing a field clears what the database said about it
    if (Object.keys(serverErr).length) setServerErr({});
  };
  const setMember = (i: number, patch: Partial<M>) => {
    setD((p) => ({ ...p, members: p.members.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
    if (Object.keys(serverErr).length) setServerErr({});
  };

  const next = async () => {
    if (!stepValid(step)) {
      setTried(true);
      return;
    }
    setTried(false);
    if (step < 4) {
      setStep(step + 1);
      return;
    }
    if (!e || sending) return;
    setSending(true);
    setSendError(null);
    const t = (s: string) => s.trim();
    try {
      await submitRegistration({
        id: regId.current,
        edition_id: e.id,
        team_type: solo ? 'solo' : d.team_type,
        team_name: solo ? `Solo · ${t(members[0].name)} · ${regId.current.slice(0, 4)}` : t(d.team_name),
        school: solo ? t(members[0].school) : school || d.same_school === 'yes' ? t(d.school) : null,
        district: null,
        school_address: school ? t(d.school_address) : null,
        school_email: school ? t(d.school_email) : null,
        school_phone: school ? t(d.school_phone) : null,
        coordinator_name: school ? t(d.coordinator_name) : null,
        coordinator_email: school ? t(d.coordinator_email) : null,
        coordinator_phone: school ? t(d.coordinator_phone) : null,
        members: members.map((m) => ({ name: t(m.name), email: t(m.email), phone: t(m.phone), grade: t(m.grade), ...(school ? {} : { school: !solo && d.same_school === 'yes' ? t(d.school) : t(m.school) }) })),
        guardian_name: school ? null : t(d.guardian_name),
        guardian_phone: school ? null : t(d.guardian_phone),
        heard_from: school ? null : d.heard_from,
        needs_members: solo ? true : null,
        confirmations: CONFIRM[d.team_type],
        consent: true,
      });
      setDone(true);
      setStep(5);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
    } catch (x) {
      if (x instanceof RegistrationClash) {
        // point at the exact field, and go back to its step
        let key = 'team_name';
        if (x.kind === 'email') key = `m${Math.max(0, members.findIndex((m) => normEmail(m.email) === normEmail(x.value)))}email`;
        if (x.kind === 'phone') key = `m${Math.max(0, members.findIndex((m) => normPhone(m.phone) === normPhone(x.value)))}phone`;
        setServerErr({ [key]: x.message });
        setStep(stepOf(key));
        setSendError(null);
      } else setSendError((x as Error).message || 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!e) return null;

  const studentFields = (
    <div className="space-y-5 pt-6">
      {!school && !solo && (
        <div className="rounded-2xl border border-line p-4 sm:p-5">
          <p className="text-[15px] font-medium">Are all students from the same school or college?</p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Same school">
            {(['yes', 'no'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={d.same_school === v}
                onClick={() => set({ same_school: v })}
                className={`h-10 rounded-full border px-5 text-[14px] transition-colors ${d.same_school === v ? 'border-accent bg-accent text-accent-ink' : 'border-line hover:border-ink/40'}`}
              >
                {v === 'yes' ? 'Yes, same school' : 'No, different schools'}
              </button>
            ))}
          </div>
          {err('same_school') && <span className="mt-1.5 block text-[13px] text-[#ff6b6b]">{err('same_school')}</span>}
          {d.same_school === 'yes' && (
            <div className="mt-4">
              <Field label="School / college name" error={err('school')}>
                <input className="field" value={d.school} aria-invalid={!!err('school')} onChange={(x) => set({ school: x.target.value })} />
              </Field>
            </div>
          )}
        </div>
      )}
      {members.map((m, i) => (
        <fieldset key={i} className="rounded-2xl border border-line p-4 sm:p-5">
          <legend className="px-2 font-mono text-[12px] uppercase tracking-[0.08em] text-muted">
            {solo ? (
              'Your details'
            ) : (
              <>
                Student {i + 1}
                {i === 0 ? ' · team leader' : ''}
              </>
            )}
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" error={err(`m${i}name`)}>
              <input className="field" value={m.name} aria-invalid={!!err(`m${i}name`)} onChange={(x) => setMember(i, { name: x.target.value })} autoComplete={i === 0 ? 'name' : 'off'} />
            </Field>
            <Field label="Grade / class" error={err(`m${i}grade`)}>
              {levels.length ? (
                <select className="field" value={m.grade} aria-invalid={!!err(`m${i}grade`)} onChange={(x) => setMember(i, { grade: x.target.value })}>
                  <option value="">Select</option>
                  {levels.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              ) : (
                <input className="field" value={m.grade} placeholder="e.g. Grade 12" aria-invalid={!!err(`m${i}grade`)} onChange={(x) => setMember(i, { grade: x.target.value })} maxLength={60} />
              )}
            </Field>
            {!school && (solo || d.same_school === 'no') && (
              <Field label="School / college name" error={err(`m${i}school`)} wide>
                <input className="field" value={m.school} aria-invalid={!!err(`m${i}school`)} onChange={(x) => setMember(i, { school: x.target.value })} />
              </Field>
            )}
            <Field label={`${school ? 'School or personal email' : 'Email'}${i >= CONTACTS_REQUIRED ? ' (optional)' : ''}`} error={err(`m${i}email`)}>
              <input className="field" type="email" value={m.email} aria-invalid={!!err(`m${i}email`)} onChange={(x) => setMember(i, { email: x.target.value })} autoComplete={i === 0 ? 'email' : 'off'} />
            </Field>
            <Field label={`Contact number${i >= CONTACTS_REQUIRED ? ' (optional)' : ''}`} error={err(`m${i}phone`)}>
              <input className="field" type="tel" inputMode="tel" placeholder="98XXXXXXXX" value={m.phone} aria-invalid={!!err(`m${i}phone`)} onChange={(x) => setMember(i, { phone: x.target.value })} autoComplete={i === 0 ? 'tel' : 'off'} />
            </Field>
          </div>
        </fieldset>
      ))}
      <p className="text-[13px] text-muted">
        {solo ? (
          'Your email and mobile number can’t already be used in another registration.'
        ) : (
          <>
        Students 1 to {Math.min(CONTACTS_REQUIRED, size)} need their own email and mobile number{size > CONTACTS_REQUIRED ? '; for the others they are optional' : ''}. A number or email can’t be used twice or be in another team.
          </>
        )}
      </p>
    </div>
  );

  const teamFields = (
    <>
      <Field label="Team name" error={err('team_name')} wide>
        <input className="field" value={d.team_name} aria-invalid={!!err('team_name')} onChange={(x) => set({ team_name: x.target.value })} autoComplete="off" maxLength={60} />
        {!err('team_name') && nameTaken && <span className="mt-1.5 block text-[13px] text-[#ffcf5a]">This name is already taken.</span>}
      </Field>
      <Field label="Number of team members">
        <select className="field" value={size} onChange={(x) => set({ size: Number(x.target.value) })}>
          {sizes.map((n) => (
            <option key={n} value={n}>
              {n} students
            </option>
          ))}
        </select>
      </Field>
    </>
  );

  const confirmFields = (
    <div className="pt-6">
      <div className="space-y-3">
        {CONFIRM[d.team_type].map((text, i) => (
          <label key={i} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${err(`confirm${i}`) ? 'border-[#ff6b6b]/60' : 'border-line'}`}>
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
              checked={d.confirms[i]}
              onChange={(x) => set({ confirms: d.confirms.map((c, k) => (k === i ? x.target.checked : c)) })}
            />
            <span className="text-[15px]">{text.replace('the event', `the ${brand} event`)}</span>
          </label>
        ))}
      </div>
      <dl className="mt-6">
        <Fact k="Team" v={solo ? 'Solo applicant: we’ll match you with a team' : `${d.team_name} · ${size} students`} />
        {school ? (
          <>
            <Fact k="School" v={d.school} />
            <Fact k="Teacher" v={`${d.coordinator_name} · ${d.coordinator_phone}`} />
          </>
        ) : (
          <Fact k="Guardian" v={`${d.guardian_name} · ${d.guardian_phone}`} />
        )}
        {members.map((m, i) => (
          <Fact key={i} k={i === 0 ? 'Team leader' : `Student ${i + 1}`} v={`${m.name} · ${m.grade}`} />
        ))}
      </dl>
      <p className="mt-6 rounded-2xl border border-line bg-bg/40 p-4 text-[14px] text-ink/80">
        <span className="font-medium text-ink">Fee:</span> {feePolicyText(e.fee_npr, e.fee_policy)}
        <br />
        <span className="font-medium text-ink">Privacy:</span> we use these details only to run {brand} and contact your team, school and guardian about it. We never sell or publish them.
      </p>
      {sendError && <p className="mt-4 text-[14px] text-[#ff6b6b]">{sendError}</p>}
    </div>
  );

  const typeSelect = (
    <Field label="Registering as" wide>
      <select
        className="field"
        value={d.team_type}
        onChange={(x) => {
          set({ team_type: x.target.value as TeamType });
          setTried(false);
        }}
      >
        <option value="school">School / organization team</option>
        <option value="independent">Independent team (students on their own)</option>
      </select>
    </Field>
  );

  return (
    <section id="register" ref={sec} className="gl-zone relative overflow-hidden py-[clamp(80px,12vh,140px)]">
      {/* 3D data landscape behind the panel */}
      {gl && (
        <Suspense fallback={null}>
          <RegisterTerrain palette={palette} lowPower={mobileGl} />
        </Suspense>
      )}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_20%_40%,var(--bg)_10%,transparent_70%)]" aria-hidden />
      <div className="wrap relative grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5 lg:pt-6">
          <p className="tag mb-5" data-reveal>
            Register
          </p>
          <h2 data-reveal className="h-section">
            {e.registration_open ? (
              <>
                Register for <span className="grad-text">{e.title}.</span>
              </>
            ) : (
              <>
                Registration <span className="text-muted">opens soon.</span>
              </>
            )}
          </h2>
          <p data-reveal className="mt-5 max-w-[40ch] text-[17px] text-muted">
            Schools can register a team with a supervising teacher. Students whose school isn’t registering can form their own team, even across schools. Your answers are saved on this
            device as you go.
          </p>
          <div data-reveal className="mt-8 flex flex-wrap items-center gap-2">
            {[teamLabel(minM, maxM), e.fee_npr > 0 ? `${feeLabel(e.fee_npr)} per team` : 'Free'].map((x) => (
              <span key={x} className="glass rounded-full px-3.5 py-1.5 text-[13px]">
                {x}
              </span>
            ))}
            <Link to={`/edition/${e.slug}`} className="link-draw ml-1 text-[14px] text-accent">
              Venue, dates and rules →
            </Link>
          </div>
        </div>

        <div data-reveal className="lg:col-span-7">
          {!e.registration_open ? (
            <div className="glass rounded-[calc(28px*var(--rk))] bg-bg/50 p-8">
              <p className="text-[20px] font-medium">Registration for {e.title} isn’t open yet.</p>
              <p className="mt-2 text-muted">Write to us and we’ll tell you the day it opens.</p>
              <a className="btn btn-primary mt-6" href={`mailto:${contactEmail}?subject=Notify me: ${e.title}`}>
                Notify me <Arrow />
              </a>
            </div>
          ) : (
            <div ref={card} className="glass rounded-[calc(28px*var(--rk))] bg-bg/55 p-4 sm:p-6 md:p-8">
              {!done && (
                <div className="mb-5 border-b border-line pb-5">
                  <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-accent">{e.title}</p>
                  <h3 className="mt-1.5 text-[clamp(20px,2vw,24px)] font-semibold tracking-[-0.02em]" style={{ fontFamily: 'var(--font-heading)' }}>
                    {brand} – {school ? 'School Team Registration Form' : solo ? 'Solo Application' : 'Independent Student Team Registration Form'}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">
                    {school
                      ? `Register your school's student team. A team has ${minM === maxM ? minM : `${minM} to ${maxM}`} students, and one teacher or school representative is the team coordinator.`
                      : solo
                        ? 'No team yet? Apply on your own and we’ll match you with other solo students into a team.'
                        : `Your school isn’t registering a team? Form your own. A team has ${minM === maxM ? minM : `${minM} to ${maxM}`} students, and students from different schools can team up.`}
                  </p>
                </div>
              )}
              <Stepper
                key={d.team_type}
                step={step}
                onStepChange={(s) => {
                  // indicators: only allow going back, or forward through valid steps
                  if (s < step || [...Array(s - 1)].every((_, i) => stepValid(i + 1))) setStep(s);
                }}
                linear
                showFooter={false}
                frame={false}
                width="100%"
                theme={palette.scheme}
                accentColor={palette.accent}
                indicator="numbers"
                style={
                  {
                    '--stepper-tile': `linear-gradient(180deg, color-mix(in oklab, ${palette.ink} 12%, ${palette.surface}) 0%, ${palette.surface} 100%)`,
                    '--stepper-well': `color-mix(in oklab, ${palette.ink} 6%, transparent)`,
                    '--stepper-ink': palette.ink,
                    '--stepper-solid': palette.ink,
                    '--stepper-solid-ink': palette.bg,
                  } as React.CSSProperties
                }
                completedContent={
                  <div className="py-10 text-center" role="status">
                    <p className="eyebrow text-accent">Registered</p>
                    <p className="mx-auto mt-4 max-w-[22ch] text-[28px] font-medium tracking-[-0.02em]">
                      {d.team_name} is in. {e.venue ? `See you at ${e.venue.split(',')[0]}.` : 'We’ll send the venue soon.'}
                    </p>
                    <p className="mx-auto mt-3 max-w-[40ch] text-muted">We’ll email every member with the problem-day details.</p>
                  </div>
                }
              >
                {school
                  ? [
                      <Step key="s1" title="School">
                        <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2">
                          {typeSelect}
                          <Field label="School / college name" error={err('school')} wide>
                            <input className="field" value={d.school} aria-invalid={!!err('school')} onChange={(x) => set({ school: x.target.value })} autoComplete="organization" />
                          </Field>
                          <Field label="School address" error={err('school_address')} wide>
                            <input className="field" value={d.school_address} aria-invalid={!!err('school_address')} onChange={(x) => set({ school_address: x.target.value })} placeholder="e.g. Baneshwor, Kathmandu" />
                          </Field>
                          <Field label="School email" error={err('school_email')}>
                            <input className="field" type="email" value={d.school_email} aria-invalid={!!err('school_email')} onChange={(x) => set({ school_email: x.target.value })} />
                          </Field>
                          <Field label="School contact number (mobile)" error={err('school_phone')}>
                            <input className="field" type="tel" inputMode="tel" placeholder="98XXXXXXXX" value={d.school_phone} aria-invalid={!!err('school_phone')} onChange={(x) => set({ school_phone: x.target.value })} />
                          </Field>
                        </div>
                      </Step>,
                      <Step key="s2" title="Teacher & team">
                        <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2">
                          <Field label="Supervising teacher / coordinator name" error={err('coordinator_name')} wide>
                            <input className="field" value={d.coordinator_name} aria-invalid={!!err('coordinator_name')} onChange={(x) => set({ coordinator_name: x.target.value })} />
                          </Field>
                          <Field label="Coordinator email" error={err('coordinator_email')}>
                            <input className="field" type="email" value={d.coordinator_email} aria-invalid={!!err('coordinator_email')} onChange={(x) => set({ coordinator_email: x.target.value })} />
                          </Field>
                          <Field label="Coordinator mobile" error={err('coordinator_phone')}>
                            <input className="field" type="tel" inputMode="tel" placeholder="98XXXXXXXX" value={d.coordinator_phone} aria-invalid={!!err('coordinator_phone')} onChange={(x) => set({ coordinator_phone: x.target.value })} />
                          </Field>
                          <div className="h-px bg-line sm:col-span-2" />
                          {teamFields}
                        </div>
                      </Step>,
                      <Step key="s3" title="Students">
                        {studentFields}
                      </Step>,
                      <Step key="s4" title="Confirm">
                        {confirmFields}
                      </Step>,
                    ]
                  : [
                      <Step key="i1" title="Team">
                        <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2">
                          {typeSelect}
                          <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 sm:col-span-2 ${d.solo ? 'border-accent/60 bg-accent/[0.06]' : 'border-line'}`}>
                            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" checked={d.solo} onChange={(x) => set({ solo: x.target.checked })} />
                            <span>
                              <span className="block text-[15px] font-medium">I’m applying alone</span>
                              <span className="block text-[13px] text-muted">No team yet? Tick this and enter only your own details. We’ll match you with other solo students into a team.</span>
                            </span>
                          </label>
                          {!d.solo && teamFields}
                          {!d.solo && <p className="text-[13px] text-muted sm:col-span-2">Student 1 on the next step is the team leader, so you only enter their details once.</p>}
                        </div>
                      </Step>,
                      <Step key="i2" title={solo ? 'You' : 'Students'}>
                        {studentFields}
                      </Step>,
                      <Step key="i3" title="Guardian">
                        <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2">
                          <Field label="Parent / guardian name" error={err('guardian_name')}>
                            <input className="field" value={d.guardian_name} aria-invalid={!!err('guardian_name')} onChange={(x) => set({ guardian_name: x.target.value })} />
                          </Field>
                          <Field label="Parent / guardian mobile" error={err('guardian_phone')}>
                            <input className="field" type="tel" inputMode="tel" placeholder="98XXXXXXXX" value={d.guardian_phone} aria-invalid={!!err('guardian_phone')} onChange={(x) => set({ guardian_phone: x.target.value })} />
                          </Field>
                          <div className="h-px bg-line sm:col-span-2" />
                          <Field label={`How did you hear about ${brand}?`} error={err('heard_from')}>
                            <select className="field" value={d.heard_from} aria-invalid={!!err('heard_from')} onChange={(x) => set({ heard_from: x.target.value })}>
                              <option value="">Select</option>
                              {HEARD.map((h) => (
                                <option key={h}>{h}</option>
                              ))}
                            </select>
                          </Field>
                        </div>
                      </Step>,
                      <Step key="i4" title="Confirm">
                        {confirmFields}
                      </Step>,
                    ]}
              </Stepper>

              {!done && (
                <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
                  <button className={`btn btn-ghost ${step === 1 ? 'invisible' : ''}`} onClick={() => setStep(Math.max(1, step - 1))}>
                    Back
                  </button>
                  <div className="flex items-center gap-4">
                    {tried && !stepValid(step) && <span className="hidden text-[13px] text-[#ff6b6b] sm:inline">Check the fields above.</span>}
                    <button className="btn btn-primary" onClick={next} disabled={sending}>
                      {step < 4 ? 'Continue' : sending ? 'Submitting…' : 'Submit registration'} <Arrow />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
