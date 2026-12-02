// One email function for the site (uses Resend: https://resend.com).
//
//   { kind: 'registration', id }   a team registered      → mails private_settings.registrationEmail
//   { kind: 'partner', id }        a partner request came  → mails private_settings.notifyEmail
//   { kind: 'test', to: 'registration' | 'partner' }  admin "Send test email" (admins only)
//   { check: true }                 is email switched on?   → { configured }
//
// Public calls only act on a row created in the last 15 minutes that hasn't been mailed yet,
// and only ever mail the admin's own address, so the endpoint can't be used to spam anyone.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY  required
//   NOTIFY_FROM     optional, e.g. "BlinkBuzz <hello@blinkbuzz.com.np>" once the domain is verified in Resend
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const SITE = 'https://www.blinkbuzz.com.np';

const table = (rows: [string, unknown][]) =>
  `<table style="border-collapse:collapse">${rows
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `<tr><td style="padding:6px 14px 6px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join('')}</table>`;
const wrap = (title: string, body: string, foot: string) =>
  `<div style="font-family:system-ui,-apple-system,sans-serif;color:#0a1812;max-width:620px"><h2 style="margin:0 0 14px">${esc(title)}</h2>${body}<p style="color:#666;margin-top:22px;font-size:13px">${foot}</p></div>`;

async function send(key: string, to: string[], subject: string, html: string, replyTo?: string) {
  const from = Deno.env.get('NOTIFY_FROM') ?? 'BlinkBuzz <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  return { ok: res.ok, detail: res.ok ? '' : await res.text() };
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
  if (body.check) return json({ configured: !!key });
  if (!key) return json({ ok: false, reason: 'Email is not switched on: the RESEND_API_KEY secret is missing.' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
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
    const setting = body.to === 'partner' ? 'notifyEmail' : 'registrationEmail';
    const to = await recipients(setting);
    if (!to.length) return json({ ok: false, reason: 'Save an email address first.' });
    const r = await send(key, to, 'BlinkBuzz test email', wrap('It works.', `<p>This is a test from the BlinkBuzz admin. New ${body.to === 'partner' ? 'partner requests' : 'team registrations'} will arrive at this address.</p>`, SITE));
    return json(r.ok ? { ok: true, to } : { ok: false, reason: 'Resend refused the email.', detail: r.detail }, r.ok ? 200 : 502);
  }

  const id = String(body.id ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, reason: 'bad id' }, 400);
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  // ── new registration ────────────────────────────────────────────
  if (body.kind === 'registration') {
    const { data: r } = await db.from('registrations').select('*, editions(title, venue)').eq('id', id).is('notified_at', null).gte('created_at', since).maybeSingle();
    if (!r) return json({ ok: false, reason: 'nothing to send' });
    const to = await recipients('registrationEmail');
    if (!to.length) return json({ ok: false, reason: 'no registration email set' });
    const { data: claimed } = await db.from('registrations').update({ notified_at: new Date().toISOString() }).eq('id', id).is('notified_at', null).select('id');
    if (!claimed?.length) return json({ ok: false, reason: 'already sent' });

    const members = (r.members ?? []) as { name: string; email: string; phone: string; grade: string }[];
    const list = members
      .map((m, i) => `<tr><td style="padding:6px 10px 6px 0;color:#666">${i + 1}</td><td style="padding:6px 10px 6px 0">${esc(m.name)}</td><td style="padding:6px 10px 6px 0">${esc(m.grade)}</td><td style="padding:6px 10px 6px 0">${esc(m.email)}</td><td style="padding:6px 0">${esc(m.phone || '–')}</td></tr>`)
      .join('');
    const edition = (r as { editions?: { title?: string } }).editions?.title ?? 'the hackathon';
    const html = wrap(
      `New team for ${edition}: ${r.team_name}`,
      table([
        ['Team', r.team_name],
        ['School / college', r.school],
        ['District', r.district],
        ['Members', members.length],
        ['Guardian', r.guardian_name ? `${r.guardian_name}${r.guardian_phone ? ` · ${r.guardian_phone}` : ''}` : null],
        ['Guardian agreed online', r.guardian_name ? (r.consent ? 'Yes' : 'No, call the guardian') : null],
      ]) + `<table style="border-collapse:collapse;margin-top:14px"><tr style="color:#666;font-size:13px"><td>#</td><td>Name</td><td>Level</td><td>Email</td><td>Phone</td></tr>${list}</table>`,
      `All registrations: ${SITE}/admin → Registrations. Reply to this email to answer the team’s first member.`,
    );
    const first = members.find((m) => m.email)?.email;
    const s = await send(key, to, `New registration: ${r.team_name} (${edition})`, html, first);
    if (!s.ok) {
      await db.from('registrations').update({ notified_at: null }).eq('id', id);
      return json({ ok: false, reason: 'send failed', detail: s.detail }, 502);
    }
    return json({ ok: true });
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
      'New BlinkBuzz partner request',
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
