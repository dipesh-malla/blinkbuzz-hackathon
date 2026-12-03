// One email function for the site (Gmail SMTP, or Resend: https://resend.com).
//
//   { kind: 'registration', id }   a team registered      → mails private_settings.registrationEmail
//   { kind: 'partner', id }        a partner request came  → mails private_settings.notifyEmail
//   { kind: 'test', to: 'registration' | 'partner' | 'confirm' }  admin test emails (admins only)
//   { check: true }                 is email switched on?   → { configured, smtp }
//
// A new registration also emails the team leader a confirmation (Admin → Registrations →
// "Confirmation to the team leader"), sent from private_settings.fromEmail (e.g. info@blinkbuzz.com.np).
// That works through Resend once the address's domain is verified in Resend, or through SMTP.
//
// Public calls only act on a row created in the last 15 minutes that hasn't been mailed yet
// (each registration is mailed once), so the endpoint can't be used to send mail at will.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY  sends everything; from fromEmail once its domain is verified in Resend
//   SMTP_PASSWORD   optional instead of Resend: password of the SMTP login private_settings.smtpUser (Gmail app password)
//   NOTIFY_FROM     optional, e.g. "BlinkBuzz <hello@blinkbuzz.com.np>" once the domain is verified in Resend
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.9.16';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const SITE = 'https://prayogya.blinkbuzz.com.np';

const table = (rows: [string, unknown][]) =>
  `<table style="border-collapse:collapse">${rows
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `<tr><td style="padding:6px 14px 6px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join('')}</table>`;
const wrap = (title: string, body: string, foot: string) =>
  `<div style="font-family:system-ui,-apple-system,sans-serif;color:#0a1812;max-width:620px"><h2 style="margin:0 0 14px">${esc(title)}</h2>${body}<p style="color:#666;margin-top:22px;font-size:13px">${foot}</p></div>`;

let senderName = 'BlinkBuzz';
let smtpUser = '';
let fromEmail = '';
let domainOk = false;

/** Is the domain of the sending address verified in Resend? */
async function resendDomainVerified(key: string | undefined, email: string) {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!key || !domain) return false;
  try {
    const res = await fetch('https://api.resend.com/domains', { headers: { Authorization: `Bearer ${key}` } });
    if (!res.ok) return false;
    const j = await res.json();
    return (j.data ?? []).some((d: { name: string; status: string }) => d.name?.toLowerCase() === domain && d.status === 'verified');
  } catch {
    return false;
  }
}
const SMTP_PASSWORD = (Deno.env.get('SMTP_PASSWORD') ?? '').replace(/\s+/g, '');

/** Gmail first (when the app password is set), otherwise Resend. */
async function send(key: string | undefined, to: string[], subject: string, html: string, replyTo?: string): Promise<{ ok: boolean; detail: string }> {
  const name = senderName.replace(/[<>"]/g, '');
  if (SMTP_PASSWORD && smtpUser) {
    try {
      const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: smtpUser, pass: SMTP_PASSWORD } });
      await t.sendMail({ from: `"${name}" <${fromEmail || smtpUser}>`, to: to.join(', '), subject, html, ...(replyTo ? { replyTo } : {}) });
      return { ok: true, detail: '' };
    } catch (e) {
      return { ok: false, detail: `Gmail: ${(e as Error).message}` };
    }
  }
  if (!key) return { ok: false, detail: 'No email service set up.' };
  const from = fromEmail && domainOk ? `${name} <${fromEmail}>` : (Deno.env.get('NOTIFY_FROM') ?? `${name} <onboarding@resend.dev>`);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  return { ok: res.ok, detail: res.ok ? '' : await res.text() };
}

const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kathmandu' }) : '');
const npr = (n: number) => `NPR ${n.toLocaleString('en-IN')}`;
function feeRule(fee: number, policy?: string) {
  if (!fee) return 'Taking part is free.';
  if (policy === 'on_apply_refundable') return `The fee is ${npr(fee)} per team, paid now and refunded in full if your team is not selected.`;
  if (policy === 'on_apply_nonrefundable') return `The fee is ${npr(fee)} per team and is not refundable.`;
  return `The fee of ${npr(fee)} per team is paid only after your team is selected. We'll email you how to pay.`;
}

/** The confirmation the team leader receives. */
// deno-lint-ignore no-explicit-any
function leaderMail(r: any, ed: any, brand: string, note: string) {
  const members = (r.members ?? []) as { name: string; grade?: string }[];
  const lead = members[0]?.name?.split(' ')[0] || 'there';
  const facts: [string, unknown][] = [
    ['Team', r.team_type === 'solo' ? null : r.team_name],
    ['Registered as', r.team_type === 'solo' ? 'Solo applicant: we will match you with a team' : r.team_type === 'independent' ? 'Independent team' : 'School / organization team'],
    ['School', r.school],
    ['Students', members.map((m, i) => `${i + 1}. ${m.name}${m.grade ? ` (${m.grade})` : ''}${i === 0 ? ' – team leader' : ''}`).join('\n')],
    ['Event day', ed?.starts_at ? `${fmtDate(ed.starts_at)}${ed?.details?.dateNote ? ` (${ed.details.dateNote})` : ''}` : null],
    ['Venue', ed?.venue],
  ];
  const html = wrap(
    `You're registered for ${brand}!`,
    `<p>Hi ${esc(lead)},</p><p>Thank you for ${r.team_type === 'solo' ? 'applying' : `registering <b>${esc(r.team_name)}</b>`} for ${esc(brand)}${ed?.title ? ` ${esc(ed.title)}` : ''}. We've received your application.</p>` +
      table(facts) +
      `<h3 style="margin:22px 0 8px">What happens next</h3><ol style="padding-left:18px;margin:0">` +
      `<li style="margin:6px 0">We review applications and email selected teams${ed?.registration_closes ? ` after registration closes on ${esc(fmtDate(ed.registration_closes))}` : ''}.</li>` +
      `<li style="margin:6px 0">${esc(feeRule(ed?.fee_npr ?? 0, ed?.fee_policy))}</li>` +
      (ed?.needs_guardian ? `<li style="margin:6px 0">A parent or guardian signs consent for every participant under 18.</li>` : '') +
      `</ol>` +
      (note ? `<p style="margin-top:18px;white-space:pre-wrap">${esc(note)}</p>` : '') +
      `<p style="margin-top:18px">${r.team_type === 'solo' ? 'We will email you when we have matched you with a team.' : 'Please share this email with your teammates.'} Questions? Just reply to this email.</p>`,
    `${esc(brand)} · ${SITE}`,
  );
  return { subject: r.team_type === 'solo' ? `${brand}: we've received your application` : `${brand}: ${r.team_name} is registered`, html };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405);
  let body: { kind?: string; id?: string; check?: boolean; to?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body */
  }

  const key = Deno.env.get('RESEND_API_KEY');
  if (!body.check && !key && !SMTP_PASSWORD) return json({ ok: false, reason: 'Email is not switched on: add the SMTP_PASSWORD (Gmail) or RESEND_API_KEY secret in Supabase.' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: brandRow } = await db.from('settings').select('value').eq('key', 'brand').maybeSingle();
  const BRAND = (brandRow?.value ?? '').trim() || 'BlinkBuzz';
  senderName = BRAND;
  const priv = async (k: string) => ((await db.from('private_settings').select('value').eq('key', k).maybeSingle()).data?.value ?? '').trim();
  smtpUser = await priv('smtpUser');
  fromEmail = await priv('fromEmail');
  const smtpReady = !!SMTP_PASSWORD && !!smtpUser;
  domainOk = !smtpReady && !!fromEmail ? await resendDomainVerified(key, fromEmail) : false;
  // can we send to anyone (not just ourselves) from the chosen address?
  const canSendOut = smtpReady || domainOk;
  if (body.check) return json({ configured: !!key || smtpReady, resend: !!key, smtp: smtpReady, fromEmail, domainVerified: domainOk, canSendOut });
  const recipients = async (setting: string) => {
    const { data } = await db.from('private_settings').select('value').eq('key', setting).maybeSingle();
    return (data?.value ?? '').split(/[,;\s]+/).filter((x: string) => x.includes('@')).slice(0, 5);
  };

  // ── admin test email ────────────────────────────────────────────
  if (body.kind === 'test') {
    const auth = req.headers.get('Authorization') ?? '';
    const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: isAdmin } = await asUser.rpc('is_admin');
    if (!isAdmin) return json({ ok: false, reason: 'Only admins can send a test email.' }, 403);
    if (body.to === 'confirm') {
      if (!fromEmail) return json({ ok: false, reason: 'Save the “Send from” address first.' });
      if (!canSendOut) return json({ ok: false, reason: `${fromEmail.split('@')[1]} is not verified in Resend yet. Verify it (Resend → Domains), then try again.` });
      const to = (await recipients('registrationEmail')).length ? await recipients('registrationEmail') : [fromEmail];
      const { data: ed } = await db.from('editions').select('*').eq('is_current', true).maybeSingle();
      const sample = { team_name: 'Sample Team', team_type: 'school', school: 'Your School', members: [{ name: 'Team Leader', email: to[0], grade: 'Grade 11' }, { name: 'Student Two', grade: 'Grade 11' }, { name: 'Student Three', grade: 'Grade 12' }] };
      const m = leaderMail(sample, ed, BRAND, await priv('confirmNote'));
      const r = await send(key, to, `[Test] ${m.subject}`, m.html, fromEmail);
      return json(r.ok ? { ok: true, to } : { ok: false, reason: 'The email was refused.', detail: r.detail }, r.ok ? 200 : 502);
    }
    const setting = body.to === 'partner' ? 'notifyEmail' : 'registrationEmail';
    const to = await recipients(setting);
    if (!to.length) return json({ ok: false, reason: 'Save an email address first.' });
    const r = await send(key, to, `${BRAND} test email`, wrap('It works.', `<p>This is a test from the ${BRAND} admin. New ${body.to === 'partner' ? 'partner requests' : 'team registrations'} will arrive at this address.</p>`, SITE));
    return json(r.ok ? { ok: true, to } : { ok: false, reason: 'The email was refused.', detail: r.detail }, r.ok ? 200 : 502);
  }

  const id = String(body.id ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, reason: 'bad id' }, 400);
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  // ── new registration ────────────────────────────────────────────
  if (body.kind === 'registration') {
    const { data: r } = await db.from('registrations').select('*, editions(title, venue)').eq('id', id).is('notified_at', null).gte('created_at', since).maybeSingle();
    if (!r) return json({ ok: false, reason: 'nothing to send' });
    const to = await recipients('registrationEmail');
    const leader = ((r.members ?? [])[0]?.email ?? '').trim();
    const confirmOn = (await priv('confirmLeader')) !== 'false' && canSendOut && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(leader);
    if (!to.length && !confirmOn) return json({ ok: false, reason: 'no registration email set' });
    const { data: claimed } = await db.from('registrations').update({ notified_at: new Date().toISOString() }).eq('id', id).is('notified_at', null).select('id');
    if (!claimed?.length) return json({ ok: false, reason: 'already sent' });

    // confirmation to the team leader
    let leaderSent = false;
    if (confirmOn) {
      const { data: ed } = await db.from('editions').select('*').eq('id', r.edition_id).maybeSingle();
      const m = leaderMail(r, ed, BRAND, await priv('confirmNote'));
      leaderSent = (await send(key, [leader], m.subject, m.html, fromEmail)).ok;
    }
    if (!to.length) return json({ ok: true, leader: leaderSent });

    const members = (r.members ?? []) as { name: string; email: string; phone: string; grade: string; school?: string }[];
    const indep = r.team_type !== 'school';
    const td = 'padding:6px 10px 6px 0';
    const list = members
      .map((m, i) => `<tr><td style="${td};color:#666">${i + 1}${i === 0 ? ' (lead)' : ''}</td><td style="${td}">${esc(m.name)}</td><td style="${td}">${esc(m.grade)}</td>${indep ? `<td style="${td}">${esc(m.school || '–')}</td>` : ''}<td style="${td}">${esc(m.email)}</td><td style="padding:6px 0">${esc(m.phone || '–')}</td></tr>`)
      .join('');
    const edition = (r as { editions?: { title?: string } }).editions?.title ?? 'the hackathon';
    const html = wrap(
      r.team_type === 'solo' ? `New solo applicant for ${edition}: ${members[0]?.name ?? ''}` : `New team for ${edition}: ${r.team_name}`,
      table([
        ['Team', r.team_name],
        ['Registered as', r.team_type === 'solo' ? 'Solo applicant (match into a team in Admin → Registrations)' : indep ? 'Independent team' : 'School / organization team'],
        ['School / organization', indep ? null : r.school],
        ['School address', indep ? null : r.school_address],
        ['School email', indep ? null : r.school_email],
        ['School mobile', indep ? null : r.school_phone],
        ['Supervising teacher', indep ? null : [r.coordinator_name, r.coordinator_phone, r.coordinator_email].filter(Boolean).join(' · ')],
        ['Guardian', indep && r.guardian_name ? `${r.guardian_name}${r.guardian_phone ? ` · ${r.guardian_phone}` : ''}` : null],
        ['Heard about us from', indep ? r.heard_from : null],
        ['Needs help finding members', indep && r.needs_members != null ? (r.needs_members ? 'Yes' : 'No') : null],
        ['Students', members.length],
      ]) + `<table style="border-collapse:collapse;margin-top:14px"><tr style="color:#666;font-size:13px"><td>#</td><td>Name</td><td>Grade</td>${indep ? '<td>School / college</td>' : ''}<td>Email</td><td>Mobile</td></tr>${list}</table>`,
      `All registrations: ${SITE}/admin → Registrations. Reply to this email to answer the team leader.`,
    );
    const first = members.find((m) => m.email)?.email;
    const s = await send(key, to, r.team_type === 'solo' ? `New solo applicant: ${members[0]?.name ?? ''} (${edition})` : `New registration: ${r.team_name} (${edition})`, html, first);
    if (!s.ok) return json({ ok: false, reason: 'send failed', detail: s.detail, leader: leaderSent }, 502);
    return json({ ok: true, leader: leaderSent });
  }

  // ── new partner request ─────────────────────────────────────────
  if (body.kind === 'partner') {
    const { data: r } = await db.from('sponsor_requests').select('*').eq('id', id).is('notified_at', null).gte('created_at', since).maybeSingle();
    if (!r) return json({ ok: false, reason: 'nothing to send' });
    const to = await recipients('notifyEmail');
    if (!to.length) return json({ ok: false, reason: 'no notify email set' });
    const { data: claimed } = await db.from('sponsor_requests').update({ notified_at: new Date().toISOString() }).eq('id', id).is('notified_at', null).select('id');
    if (!claimed?.length) return json({ ok: false, reason: 'already sent' });
    const html = wrap(
      `New ${BRAND} partner request`,
      table([
        ['Company', r.company],
        ['Contact', r.contact_name],
        ['Email', r.email],
        ['Phone', r.phone],
        ['Website', r.website],
        ['Interested in', r.tier_interest],
        ['Message', r.message],
      ]),
      `Reply to this email to contact them directly. All requests: ${SITE}/admin → Sponsors.`,
    );
    const s = await send(key, to, `New partner request: ${r.company}`, html, r.email);
    if (!s.ok) {
      await db.from('sponsor_requests').update({ notified_at: null }).eq('id', id);
      return json({ ok: false, reason: 'send failed', detail: s.detail }, 502);
    }
    return json({ ok: true });
  }

  return json({ ok: false, reason: 'unknown kind' }, 400);
});
