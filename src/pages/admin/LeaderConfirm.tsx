import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Pill, Toggle } from './kit';

/**
 * "Confirmation to the team leader": after a team registers, Student 1 gets an email from the
 * organisers' Gmail. The address lives in private_settings (admins only); the Gmail app password
 * is a Supabase secret (SMTP_PASSWORD) and never touches the site or the database.
 */
export default function LeaderConfirm() {
  const [from, setFrom] = useState('');
  const [savedFrom, setSavedFrom] = useState('');
  const [on, setOn] = useState(true);
  const [note, setNote] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [smtp, setSmtp] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase!
      .from('private_settings')
      .select('key, value')
      .in('key', ['smtpUser', 'confirmLeader', 'confirmNote'])
      .then(({ data }) => {
        const get = (k: string) => data?.find((r) => r.key === k)?.value ?? '';
        setFrom(get('smtpUser'));
        setSavedFrom(get('smtpUser'));
        setOn(get('confirmLeader') !== 'false');
        setNote(get('confirmNote'));
        setSavedNote(get('confirmNote'));
      });
    supabase!.functions
      .invoke('notify', { body: { check: true } })
      .then(({ data }) => setSmtp(!!data?.smtp))
      .catch(() => setSmtp(false));
  }, []);

  const put = async (key: string, value: string) => {
    const { error } = value ? await supabase!.from('private_settings').upsert({ key, value }) : await supabase!.from('private_settings').delete().eq('key', key);
    if (error) throw error;
  };

  const validFrom = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(from.trim());
  const dirty = from.trim() !== savedFrom || note !== savedNote;

  const save = async () => {
    if (from.trim() && !validFrom) return setMsg({ ok: false, text: 'Check the email address.' });
    setMsg(null);
    try {
      await put('smtpUser', from.trim());
      await put('confirmNote', note.trim());
      setSavedFrom(from.trim());
      setSavedNote(note.trim());
      setNote(note.trim());
      setMsg({ ok: true, text: 'Saved.' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  const toggle = async (v: boolean) => {
    setOn(v);
    try {
      await put('confirmLeader', v ? 'true' : 'false');
    } catch (e) {
      setOn(!v);
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  const test = async () => {
    setBusy(true);
    setMsg(null);
    const { data, error } = await supabase!.functions.invoke('notify', { body: { kind: 'test', to: 'confirm' } });
    setBusy(false);
    if (data?.ok) return setMsg({ ok: true, text: `Sample confirmation sent to ${data.to.join(', ')}. Check the inbox (and Spam).` });
    let reason = data?.reason as string | undefined;
    let detail = data?.detail as string | undefined;
    if (!reason && error && 'context' in error) {
      try {
        const j = await (error as { context: Response }).context.json();
        reason = j.reason;
        detail = j.detail;
      } catch {
        /* not JSON */
      }
    }
    const hint = /535|Username and Password not accepted|BadCredentials/i.test(detail ?? '')
      ? ' Gmail rejected the login: check that SMTP_PASSWORD is the 16-letter app password of this exact address.'
      : '';
    setMsg({ ok: false, text: `${reason ?? error?.message ?? 'Could not send.'}${hint}${detail && !hint ? ` (${detail.slice(0, 160)})` : ''}` });
  };

  const ready = smtp && !!savedFrom;

  return (
    <div className="mb-5 rounded-xl border border-line bg-bg/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="text-[15px] font-medium">Confirmation email to the team leader</p>
          {smtp === null ? null : ready && on ? <Pill tone="on">On</Pill> : !on ? <Pill tone="off">Off</Pill> : <Pill tone="warn">Needs setup</Pill>}
        </div>
      </div>
      <p className="mt-1 text-[13px] text-muted">When a team registers, Student 1 (the team leader) gets an email with the team details and what happens next, sent from the Gmail address below.</p>

      <div className="mt-4">
        <Toggle on={on} onChange={toggle} title="Send the confirmation" hint="Off: only you get the registration email." />
      </div>

      <label className="mt-4 block">
        <span className="label">Send from (Gmail address)</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="field h-11" type="email" placeholder="info.blinkbuzz@gmail.com" value={from} onChange={(e) => setFrom(e.target.value)} />
          <button className="btn btn-primary h-11 shrink-0 px-5 text-[14px]" onClick={save} disabled={!dirty}>
            Save
          </button>
          <button className="btn btn-ghost h-11 shrink-0 px-5 text-[14px]" onClick={test} disabled={!ready || busy || dirty}>
            {busy ? 'Sending…' : 'Send me a sample'}
          </button>
        </div>
      </label>

      <label className="mt-3 block">
        <span className="label">Extra message in the email (optional)</span>
        <textarea className="field" rows={2} placeholder="e.g. Join our WhatsApp group for updates: …" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      <p className="mt-2 text-[13px] text-muted">
        {smtp === null
          ? 'Checking email setup…'
          : smtp
            ? savedFrom
              ? `Ready: confirmations go out from ${savedFrom}. Your own registration alerts above are sent from it too.`
              : 'The Gmail password is set: now save the Gmail address it belongs to.'
            : 'Not set up yet: add the Gmail app password as the SMTP_PASSWORD secret in Supabase (Edge Functions → Secrets). Never type it here.'}
      </p>
      {msg && <p className={`mt-1 text-[13px] ${msg.ok ? 'text-accent' : 'text-[#ff6b6b]'}`}>{msg.text}</p>}
    </div>
  );
}
