import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Pill, Toggle } from './kit';

/**
 * "Confirmation to the team leader": after a team registers, Student 1 gets an email from the
 * organisers' address (private_settings.fromEmail, admins only). It goes out through Resend once
 * that address's domain is verified there; no password is stored on the site.
 */
export default function LeaderConfirm() {
  const [from, setFrom] = useState('');
  const [savedFrom, setSavedFrom] = useState('');
  const [on, setOn] = useState(true);
  const [note, setNote] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [status, setStatus] = useState<{ canSendOut: boolean; domainVerified: boolean; resend: boolean } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const check = () =>
    supabase!.functions
      .invoke('notify', { body: { check: true } })
      .then(({ data }) => setStatus({ canSendOut: !!data?.canSendOut, domainVerified: !!data?.domainVerified, resend: !!data?.resend }))
      .catch(() => setStatus({ canSendOut: false, domainVerified: false, resend: false }));

  useEffect(() => {
    supabase!
      .from('private_settings')
      .select('key, value')
      .in('key', ['fromEmail', 'confirmLeader', 'confirmNote'])
      .then(({ data }) => {
        const get = (k: string) => data?.find((r) => r.key === k)?.value ?? '';
        setFrom(get('fromEmail'));
        setSavedFrom(get('fromEmail'));
        setOn(get('confirmLeader') !== 'false');
        setNote(get('confirmNote'));
        setSavedNote(get('confirmNote'));
      });
    check();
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
      await put('fromEmail', from.trim());
      await put('confirmNote', note.trim());
      setSavedFrom(from.trim());
      setSavedNote(note.trim());
      setNote(note.trim());
      setMsg({ ok: true, text: 'Saved.' });
      check();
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
    const hint = '';
    setMsg({ ok: false, text: `${reason ?? error?.message ?? 'Could not send.'}${hint}${detail && !hint ? ` (${detail.slice(0, 160)})` : ''}` });
  };

  const ready = !!status?.canSendOut && !!savedFrom;
  const domain = savedFrom.split('@')[1] ?? 'your domain';

  return (
    <div className="mb-5 rounded-xl border border-line bg-bg/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="text-[15px] font-medium">Confirmation email to the team leader</p>
          {status === null ? null : ready && on ? <Pill tone="on">On</Pill> : !on ? <Pill tone="off">Off</Pill> : <Pill tone="warn">Needs setup</Pill>}
        </div>
      </div>
      <p className="mt-1 text-[13px] text-muted">When a team registers, Student 1 (the team leader) gets an email with the team details and what happens next, sent from the address below.</p>

      <div className="mt-4">
        <Toggle on={on} onChange={toggle} title="Send the confirmation" hint="Off: only you get the registration email." />
      </div>

      <label className="mt-4 block">
        <span className="label">Send from</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="field h-11" type="email" placeholder="info@blinkbuzz.com.np" value={from} onChange={(e) => setFrom(e.target.value)} />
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
        {status === null
          ? 'Checking email setup…'
          : !savedFrom
            ? 'Save the address the emails should come from.'
            : ready
              ? `Ready: confirmations and your own alerts go out from ${savedFrom}.`
              : !status.resend
                ? 'Email isn’t connected: the RESEND_API_KEY secret is missing in Supabase.'
                : `Waiting for ${domain} to be verified in Resend (resend.com → Domains). Until then nothing is sent to team leaders; your own alerts still arrive.`}
      </p>
      {msg && <p className={`mt-1 text-[13px] ${msg.ok ? 'text-accent' : 'text-[#ff6b6b]'}`}>{msg.text}</p>}
    </div>
  );
}
