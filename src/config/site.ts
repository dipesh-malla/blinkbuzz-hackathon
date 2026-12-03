// ─────────────────────────────────────────────────────────────
//  Site-wide defaults. Anything also editable in Admin → Settings
//  overrides these at runtime.
// ─────────────────────────────────────────────────────────────
export const site = {
  brand: 'Prayogya',
  company: 'BlinkBuzz',
  seriesName: 'Prayogya Hackathon',
  headline: 'Where Nepal’s next ideas get wired.',
  tagline:
    'A one-day hackathon for students in Nepal, organised by Blink Buzz Creation.',
  palette: 'blinkbuzz',
  contactEmail: 'hello@blinkbuzz.example',
  sponsorEmail: 'partners@blinkbuzz.example',
  location: 'Kathmandu, Nepal',
  socials: [
    { label: 'Instagram', href: 'https://instagram.com/' },
    { label: 'Facebook', href: 'https://facebook.com/' },
    { label: 'LinkedIn', href: 'https://linkedin.com/' },
  ],
};

export type SiteSettings = typeof site;
