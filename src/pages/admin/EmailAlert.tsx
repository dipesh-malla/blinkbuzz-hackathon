import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

/**
 * "Email me when …" box: the address is stored in private_settings (admins only, never public).
 * The `notify` edge function sends the mail through Resend; "Send test email" checks the whole chain.
 */
export default function EmailAlert({ settingKey, kind, label }: { settingKey: 'registrationEmail' | 'notifyEmail'; kind: 'registration' | 'partner'; label: string }) {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    supabase!
      .from('private_settings')
      .select('value')
      .eq('key', settingKey)
      .maybeSingle()
      .then(({ data }) => {
        setValue(data?.value ?? '');
        setSaved(data?.value ?? '');
      });
    supabase!.functions
      .invoke('notify', { body: { check: true } })
      .then(({ data }) => setConfigured(!!data?.configured))
      .catch(() => setConfigured(false));
  }, [settingKey]);

  const list = value.split(/[,;\s]+/).filter(Boolean);
  const ok = list.every((e) => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e));

  const save = async () => {
    if (!ok) return setMsg({ ok: false, text: 'Check the email address.' });
    const v = list.join(', ');
    const { error } = v
      ? await supabase!.from('private_settings').upsert({ key: settingKey, value: v })
      : await supabase!.from('private_settings').delete().eq('key', settingKey);
    if (error) return setMsg({ ok: false, text: error.message });
    setValue(v);
    setSaved(v);
    setMsg({ ok: true, text: 'Saved.' });
  };

  const test = async () => {
    setTesting(true);
    setMsg(null);
    const { data, error } = await supabase!.functions.invoke('notify', { body: { kind: 'test', to: kind } });
    setTesting(false);
    if (data?.ok) return setMsg({ ok: true, text: `Test email sent to ${data.to.join(', ')}. Check the inbox (and the Spam folder).` });
    // a non-2xx reply still carries our JSON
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
    const hint = detail?.includes('only send testing emails to your own email')
      ? ' Without a verified domain, Resend only delivers to the email you signed up to Resend with. Use that address here, or verify blinkbuzz.com.np in Resend.'
      : '';
    setMsg({ ok: false, text: `${reason ?? error?.message ?? 'Could not send.'}${hint}` });
  };

  return (
    <div className="mb-5 rounded-xl border border-line bg-bg/60 p-4">
      <label className="block">
        <span className="label">{label} (separate several with commas)</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="field h-11" type="text" inputMode="email" placeholder="you@gmail.com" value={value} onChange={(e) => setValue(e.target.value)} />
          <button className="btn btn-primary h-11 shrink-0 px-5 text-[14px]" onClick={save} disabled={value === saved}>
            Save
          </button>
          <button className="btn btn-ghost h-11 shrink-0 px-5 text-[14px]" onClick={test} disabled={!saved || testing || configured === false}>
            {testing ? 'Sending…' : 'Send test email'}
          </button>
        </div>
      </label>
      <p className="mt-2 text-[13px] text-muted">
        {configured === null
          ? 'Checking email setup…'
          : configured
            ? saved
              ? `Emails go to ${saved}. Reply to one to answer the sender directly.`
              : 'Email sending is ready: add an address above.'
            : 'Email sending isn’t switched on yet: set up the Gmail sender below (or the RESEND_API_KEY secret). Everything still saves here.'}
      </p>
      {msg && <p className={`mt-1 text-[13px] ${msg.ok ? 'text-accent' : 'text-[#ff6b6b]'}`}>{msg.text}</p>}
    </div>
  );
}
