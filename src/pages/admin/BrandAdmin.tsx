import { useEffect, useState } from 'react';
import { site } from '../../config/site';
import { useSite } from '../../lib/store';
import { Logo } from '../../components/Nav';
import { ErrorLine, Pill, saveSettings, shrinkImage, Toggle, uploadFile } from './kit';

/**
 * Admin → Brand: the site's name and logo. They show in the menu, footer, loading screen,
 * registration form titles, browser tab and search results.
 */
export default function BrandAdmin() {
  const { settings, reload } = useSite();
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [hasName, setHasName] = useState(false);
  const [icon, setIcon] = useState('');
  const [iconUp, setIconUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    setName(settings.brand ?? site.brand);
    setLogo(settings.logoUrl ?? '');
    setHasName(settings.logoHasName === 'true');
    setIcon(settings.iconUrl ?? '');
  }, [settings.brand, settings.logoUrl, settings.logoHasName, settings.iconUrl]);

  const dirty = name !== (settings.brand ?? site.brand) || logo !== (settings.logoUrl ?? '') || hasName !== (settings.logoHasName === 'true') || icon !== (settings.iconUrl ?? '');

  const save = async () => {
    if (name.trim().length < 2) return setErr('The name needs at least 2 characters.');
    setBusy(true);
    setErr(null);
    try {
      await saveSettings({ brand: name.trim(), logoUrl: logo, logoHasName: String(hasName && !!logo), iconUrl: icon });
      setOk(true);
      reload();
      setTimeout(() => setOk(false), 3000);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const preview = (bg: string, label: string) => (
    <div className="rounded-xl border border-line p-1">
      <div className="flex h-[76px] items-center justify-between rounded-lg px-5" style={{ background: bg }}>
        <Logo brand={name || site.brand} src={logo} hasName={hasName && !!logo} />
        <span className="hidden gap-5 text-[13px] text-muted sm:flex">
          <span>How it works</span>
          <span>Tracks</span>
          <span>Editions</span>
        </span>
      </div>
      <p className="px-2 pb-1 pt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <h2 className="text-[20px] font-medium tracking-[-0.015em]">Name & logo</h2>
            {dirty ? <Pill tone="warn">Unsaved</Pill> : <Pill tone="on">Live</Pill>}
          </div>
          <div className="flex items-center gap-3">
            {ok && <span className="text-[13px] text-accent">✓ Saved. Live everywhere.</span>}
            <button className="btn btn-primary h-10 px-5 text-[14px]" onClick={save} disabled={!dirty || busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 p-5 md:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-5">
            <ErrorLine msg={err} />
            <label className="block">
              <span className="label">Site / hackathon name</span>
              <input className="field" value={name} maxLength={24} placeholder="e.g. Prayogya" onChange={(e) => setName(e.target.value)} />
              <span className="mt-1.5 block text-[12.5px] text-muted">Used in the menu, footer, form titles, emails, the browser tab and search results.</span>
            </label>

            <div>
              <span className="label">Logo</span>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line bg-bg/40 p-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-bg">
                  {logo ? <img src={logo} alt="" className="max-h-full max-w-full object-contain p-1.5" /> : <span className="text-[11px] text-muted">Built-in</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="btn btn-ghost h-10 cursor-pointer px-4 text-[13px]">
                    {uploading ? 'Uploading…' : logo ? 'Replace logo' : 'Upload logo'}
                    <input
                      type="file"
                      accept="image/png,image/svg+xml,image/webp"
                      className="sr-only"
                      disabled={uploading}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setUploading(true);
                        setErr(null);
                        try {
                          setLogo(await uploadFile(await shrinkImage(f, 640), 'brand'));
                        } catch (x) {
                          setErr((x as Error).message);
                        } finally {
                          setUploading(false);
                        }
                      }}
                    />
                  </label>
                  {logo && (
                    <button type="button" className="btn btn-ghost h-10 px-4 text-[13px]" onClick={() => setLogo('')}>
                      Use built-in mark
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[12.5px] text-muted">PNG or SVG with a transparent background works best. Square icons and wide logos both work.</p>
            </div>

            <div>
              <span className="label">Browser tab icon</span>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line bg-bg/40 p-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-bg">
                  {icon ? <img src={icon} alt="" className="max-h-full max-w-full object-contain p-1" /> : <span className="text-[10px] text-muted">Built-in</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="btn btn-ghost h-10 cursor-pointer px-4 text-[13px]">
                    {iconUp ? 'Uploading…' : icon ? 'Replace icon' : 'Upload tab icon'}
                    <input
                      type="file"
                      accept="image/png,image/svg+xml,image/webp"
                      className="sr-only"
                      disabled={iconUp}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setIconUp(true);
                        setErr(null);
                        try {
                          setIcon(await uploadFile(await shrinkImage(f, 256), 'brand'));
                        } catch (x) {
                          setErr((x as Error).message);
                        } finally {
                          setIconUp(false);
                        }
                      }}
                    />
                  </label>
                  {icon && (
                    <button type="button" className="btn btn-ghost h-10 px-4 text-[13px]" onClick={() => setIcon('')}>
                      Use the built-in icon
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[12.5px] text-muted">The small picture in the browser tab. Use a square symbol without text (empty = the built-in Prayogya bulb icon).</p>
            </div>

            <div className={`rounded-xl border border-line bg-bg/40 p-4 ${logo ? '' : 'opacity-50'}`}>
              <Toggle
                on={hasName && !!logo}
                disabled={!logo}
                onChange={setHasName}
                title="My logo already includes the name"
                hint={logo ? 'Shows only your logo, without the name written next to it.' : 'Upload a logo first.'}
              />
            </div>
          </div>

          <div className="space-y-3">
            <p className="label">Preview</p>
            {preview('var(--bg)', 'Menu bar')}
            {preview('color-mix(in oklab, var(--surface) 70%, var(--bg))', 'Footer')}
            <p className="text-[12.5px] text-muted">The share image for WhatsApp and Facebook is a fixed picture; ask your developer to regenerate it after a name change.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
