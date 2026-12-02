import { supabase, isDemo, SUPABASE_KEY, SUPABASE_URL } from './supabase';
import { demoEditions, demoFaqs, demoMedia, demoSponsors, demoTracks } from './demo';
import type { Edition, EditionDetails, Faq, FeePolicy, Media, Registration, Settings, Sponsor, SponsorRequest, Track } from './types';

export async function getEditions(): Promise<Edition[]> {
  if (!supabase) return demoEditions;
  const { data, error } = await supabase.from('editions').select('*').order('number');
  if (error) throw error;
  return data as Edition[];
}

export async function getSponsors(): Promise<Sponsor[]> {
  if (!supabase) return demoSponsors;
  const { data, error } = await supabase.from('sponsors').select('*').order('sort');
  if (error) throw error;
  return data as Sponsor[];
}

export async function getMedia(): Promise<Media[]> {
  if (!supabase) return demoMedia;
  const { data, error } = await supabase.from('media').select('*').order('sort');
  if (error) throw error;
  return data as Media[];
}

export async function getTracks(): Promise<Track[]> {
  if (!supabase) return demoTracks;
  const { data, error } = await supabase.from('tracks').select('*').order('sort');
  if (error) throw error;
  return data as Track[];
}

export async function getFaqs(): Promise<Faq[]> {
  if (!supabase) return demoFaqs;
  const { data, error } = await supabase.from('faqs').select('*').order('sort');
  if (error) throw error;
  return data as Faq[];
}

export async function getSettings(): Promise<Settings> {
  if (!supabase) return {};
  const { data } = await supabase.from('settings').select('key,value');
  const out: Record<string, string> = {};
  (data ?? []).forEach((r: { key: string; value: string }) => (out[r.key] = r.value));
  return out as Settings;
}

const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));

/** A random UUID v4, also on older browsers without crypto.randomUUID. */
export function newId(): string {
  const c: Crypto = globalThis.crypto;
  if (typeof c.randomUUID === 'function') return c.randomUUID();
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Saves a registration in one go, even on a shaky connection.
 * The row gets its id here in the browser, so if a request times out after
 * the server already saved it, the retry hits "already exists" and is
 * treated as success: never a lost registration, never a duplicate.
 */
/** A registration the database refused because a name, email or phone is already used. */
export class RegistrationClash extends Error {
  kind: 'team_name' | 'email' | 'phone' | 'other';
  value: string;
  constructor(raw: string) {
    const [code, value = ''] = raw.split(':');
    const kind = code === 'team_name_taken' ? 'team_name' : code.includes('email') ? 'email' : code.includes('phone') ? 'phone' : 'other';
    super(
      kind === 'team_name'
        ? 'That team name is already taken for this edition. Please choose another.'
        : kind === 'email'
          ? `${value || 'An email'} is already registered in another team.`
          : kind === 'phone'
            ? `The phone number ${value} is already registered in another team.`
            : 'Some details are repeated. Please check the form.',
    );
    this.kind = kind;
    this.value = value;
  }
}

/** Live check while typing the team name (no other data is exposed). */
export async function teamNameAvailable(editionId: string, name: string): Promise<boolean> {
  if (isDemo || !supabase || name.trim().length < 2) return true;
  const { data, error } = await supabase.rpc('team_name_available', { p_edition: editionId, p_name: name });
  return error ? true : data !== false;
}

export async function submitRegistration(r: Registration): Promise<void> {
  if (isDemo || !supabase) {
    // Preview mode: pretend to save so the flow can be tested.
    await wait(700);
    console.info('[demo] registration', r);
    return;
  }
  const row = { ...r, id: r.id ?? newId() };
  // A plain request with the public key: one round trip, no wait for a login session the visitor doesn't have.
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' };
  const insert = async (): Promise<{ error: { code?: string; message: string } | null; status: number }> => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/registrations`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout?.(15000),
      });
      if (res.ok) return { error: null, status: res.status };
      const body = await res.json().catch(() => ({ message: res.statusText }));
      return { error: { code: body.code, message: body.message ?? 'Error' }, status: res.status };
    } catch {
      return { error: { message: 'network' }, status: 0 };
    }
  };
  let last = 'Something went wrong. Please try again.';
  for (let attempt = 1; attempt <= 4; attempt++) {
    const { error, status } = await insert();
    if (!error || error.code === '23505') {
      // saved (23505 = saved by an earlier attempt). Emailing the team is a bonus, sent in the background.
      fetch(`${SUPABASE_URL}/functions/v1/notify`, { method: 'POST', headers, body: JSON.stringify({ kind: 'registration', id: row.id }), keepalive: true }).catch(() => {});
      return;
    }
    // retry only what a retry can fix: no connection, timeouts, server hiccups
    // uniqueness checks in the database: tell the form which field to fix
    if (error.code === 'P0001') throw new RegistrationClash(error.message);
    const retryable = status === 0 || status === 408 || status === 429 || status >= 500;
    if (error.code === '42501') last = 'Registration for this edition is closed.';
    else last = retryable ? 'The connection dropped. Please check your internet and press Submit again.' : error.message;
    if (!retryable || attempt === 4) break;
    await wait(600 * attempt);
  }
  throw new Error(last);
}

/** Saves a "Become a partner" request, then asks the server to email the team (best effort). */
export async function submitSponsorRequest(r: SponsorRequest): Promise<void> {
  if (isDemo || !supabase) {
    await wait(700);
    console.info('[demo] partner request', r);
    return;
  }
  const row = { ...r, id: r.id ?? newId(), status: 'new', notified_at: null };
  let last = 'Something went wrong. Please try again.';
  let saved = false;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const { error, status } = await supabase.from('sponsor_requests').insert(row);
    if (!error || error.code === '23505') {
      saved = true;
      break;
    }
    const retryable = status === 0 || status === 408 || status === 429 || status >= 500;
    last = retryable ? 'The connection dropped. Please check your internet and send again.' : error.code === '23514' ? 'Please check the details: a field is too short or the email looks wrong.' : error.message;
    if (!retryable || attempt === 4) break;
    await wait(600 * attempt);
  }
  if (!saved) throw new Error(last);
  // the email is a bonus: the request is already saved, so never fail the form over it
  supabase.functions.invoke('notify', { body: { kind: 'partner', id: row.id } }).catch(() => {});
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export function formatDate(iso: string | null, fallback = 'To be announced') {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function feeLabel(fee: number) {
  return fee > 0 ? `NPR ${fee.toLocaleString('en-IN')}` : 'Free';
}

/**
 * Fills {fee}, {fee_rule}, {prize_pool}, {date}, {closes}, {venue}, {team}, {places}, {grades} in admin-written text
 * (FAQ answers, intros…) from the edition, so one change in Admin → Event page → Key details updates every sentence.
 */
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const hoursOf = (e: Edition) => parseInt(e.details?.hours ?? '', 10) || 9;
const numWord = (n: number) => NUM_WORDS[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Every text typed in Admin → Event page can use these tokens; they are filled from the key details,
 * so changing the fee, dates, team size or hours there updates the whole site:
 * {fee} {fee_rule} {prize_pool} {date} {closes} {venue} {team} {team_min} {team_max} {places} {grades} {hours} {hours_word} {Hours_word}
 */
export function fillTokens(text: string, e?: Edition | null) {
  if (!e || !text.includes('{')) return text;
  const levels = (e.participant_levels ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const map: Record<string, string> = {
    fee: e.fee_npr > 0 ? feeLabel(e.fee_npr) : 'free',
    fee_rule: feePolicyText(e.fee_npr, e.fee_policy),
    prize_pool: e.details?.prizePool?.trim() || 'to be announced',
    date: e.starts_at ? formatDate(e.starts_at) : 'to be announced',
    closes: e.registration_closes ? formatDate(e.registration_closes) : 'to be announced',
    venue: e.venue ?? 'to be announced',
    team: teamLabel(e.team_min, e.team_max).replace(' members', ''),
    places: e.details?.places?.trim() || '',
    grades: levels.length ? levels.join(' and ').replace(/ and (?=.* and )/g, ', ') : e.audience,
    hours: String(hoursOf(e)),
    hours_word: numWord(hoursOf(e)),
    Hours_word: cap(numWord(hoursOf(e))),
    team_min: String(e.team_min),
    team_max: String(e.team_max),
  };
  return text.replace(/\{(\w+)\}/g, (m, k: string) => map[k] ?? m);
}

/** One line on when the fee is paid, from the edition's fee policy. */
export function feePolicyText(fee: number, policy: FeePolicy = 'after_selection') {
  if (fee <= 0) return 'Free to enter.';
  const f = `${feeLabel(fee)} per team`;
  if (policy === 'on_apply_refundable') return `${f}, paid when you apply and refunded in full if your team is not selected.`;
  if (policy === 'on_apply_nonrefundable') return `${f}, paid when you apply. The fee is not refundable.`;
  return `Applying is free. ${f} is paid only after your team is selected.`;
}

export function teamLabel(min: number, max: number) {
  if (max <= 1) return 'Individual';
  return min === max ? `${min} members` : `${min}–${max} members`;
}

/** The edition's details with every token in every text filled in (cached per edition object). */
const filledCache = new WeakMap<object, EditionDetails>();
export function filledDetails(e?: Edition | null): EditionDetails {
  if (!e?.details) return {};
  const hit = filledCache.get(e);
  if (hit) return hit;
  const walk = (v: unknown): unknown =>
    typeof v === 'string' ? fillTokens(v, e) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  const out = walk(e.details) as EditionDetails;
  filledCache.set(e, out);
  return out;
}
