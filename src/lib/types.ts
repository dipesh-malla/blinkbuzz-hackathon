export type EditionStatus = 'planned' | 'upcoming' | 'live' | 'completed';

export type TimelineItem = { date: string; label: string };
export type Prize = { place: string; reward: string; note?: string };
export type Winner = { place: string; team: string; project: string };

export type Edition = {
  id: string;
  slug: string;
  number: number;
  title: string; // e.g. "Edition 01"
  industry: string | null; // e.g. "Agriculture" — null = to be announced
  problem: string | null; // problem statement — null = revealed later
  audience: string; // who can join
  venue: string | null;
  starts_at: string | null; // ISO date
  ends_at: string | null;
  registration_closes: string | null;
  registration_open: boolean;
  status: EditionStatus;
  team_min: number;
  team_max: number;
  fee_npr: number; // 0 = free
  prizes: Prize[];
  timeline: TimelineItem[];
  winners: Winner[];
  is_current: boolean;
  participant_levels?: string; // comma list shown as choices on the form, e.g. "Grade 9, Grade 10"; empty = free text
  needs_guardian?: boolean; // ask for a parent or guardian (participants under 18)
  start_time?: string | null; // "09:00" or "09:00:00", Nepal time; with starts_at it drives the countdown
  show_countdown?: boolean;
  fee_policy?: FeePolicy;
  details?: EditionDetails;
};

export type FeePolicy = 'after_selection' | 'on_apply_refundable' | 'on_apply_nonrefundable';
type Txt = { text: string };
/** Everything on the event page that the admin fills in (Admin → Event page). Empty parts stay hidden. */
export type EditionDetails = {
  fullName?: string;
  tagline?: string;
  organiser?: string;
  dateNote?: string;
  hours?: string;
  places?: string;
  prizePool?: string; // e.g. "NPR 75,000"; empty = not shown
  about?: string;
  disclaimer?: string;
  statFigure?: string;
  statText?: string;
  statSource?: string;
  statCaveat?: string;
  eligibility?: Txt[];
  challengeTitle?: string;
  challengeTag?: string; // small label above the heading and in the menu, e.g. "What you'll gain"
  challengeLabel?: string; // on each card, e.g. "Skill" → "Skill 01"
  challenges?: { name: string; text: string; color: string; visual: string }[];
  /** home-page sections switched off in Admin → Event page */
  hidden?: string[];
  whoTitle?: string;
  /** Event experience photo strip: hidden until a photo is added */
  moments?: { title: string; text: string; image: string; alt?: string }[];
  momentsTag?: string;
  momentsTitle?: string;
  /** lines under the registration band headline */
  ctaLead?: string;
  whoLead?: string;
  /** picture beside "Who can join", e.g. /who-students.webp or an uploaded URL */
  whoImage?: string;
  howTitle?: string;
  howLead?: string;
  /** background mood per home section: dark | cream | orange | black */
  tones?: Record<string, string>;
  challengeIntro?: string;
  steps?: { title: string; text: string }[];
  judging?: { name: string; weight: string }[];
  judgingNote?: string;
  prizeItems?: Txt[];
  prizeNote?: string;
  safety?: Txt[];
  packages?: { name: string; price: string; slots: string }[];
  inKind?: string;
  sponsorRules?: Txt[];
  proposalUrl?: string;
  contacts?: { name: string; phone: string }[];
  schedule?: { time: string; length: string; session: string }[];
  showSchedule?: string;
  scheduleNote?: string;
};

export type SponsorTier = 'title' | 'powered' | 'gold' | 'sponsor' | 'partner' | 'community';

/** Tiers shown in the big card slider; the rest circle on the rings. */
export const FEATURED_TIERS: SponsorTier[] = ['title', 'powered', 'gold'];

export type Sponsor = {
  id: string;
  name: string;
  logo_url: string | null;
  website: string | null;
  tier: SponsorTier;
  edition_id: string | null; // null = partner of the whole series
  sort: number;
  category?: string | null; // optional, e.g. "Food & Beverage" → "Food & Beverage sponsor"
  tier_label?: string | null; // optional custom tier name, e.g. "Hospitality partner"; tier still decides placement
  logo_bg?: 'light' | 'dark' | 'none'; // plate behind the logo
};

export type Media = {
  id: string;
  edition_id: string | null;
  kind: 'image' | 'video';
  url: string; // image URL, or YouTube URL for videos
  alt: string;
  sort: number;
};

export type TrackVisual =
  | 'neural'
  | 'candles'
  | 'pulse'
  | 'arm'
  | 'chain'
  | 'orbit'
  | 'idea'
  | 'rocket'
  | 'leaf'
  | 'shield'
  | 'cloud'
  | 'book'
  | 'cart'
  | 'globe'
  | 'bolt'
  | 'people';

export const TRACK_VISUALS: TrackVisual[] = ['people', 'book', 'globe', 'pulse', 'idea', 'neural', 'candles', 'arm', 'chain', 'orbit', 'rocket', 'leaf', 'shield', 'cloud', 'cart', 'bolt'];

/** An innovation category. Lights up a region of the hero brain. */
export type Track = {
  id: string;
  name: string; // "AI"
  blurb: string; // one line
  color: string; // hex, its glow colour
  visual: TrackVisual; // the animated mini graphic
  sort: number;
};

export type Faq = { id: string; question: string; answer: string; sort: number };

export type Member = {
  name: string;
  email: string;
  phone: string;
  grade: string;
  school?: string; // independent teams: each student's own school or college
};

export type TeamType = 'school' | 'independent';

export type Registration = {
  id?: string;
  edition_id: string;
  team_name: string;
  team_type?: TeamType | 'solo';
  school: string | null; // school teams: the school's name
  district?: string | null; // older registrations only
  school_address?: string | null;
  school_email?: string | null;
  school_phone?: string | null;
  coordinator_name?: string | null; // school teams: supervising teacher
  coordinator_email?: string | null;
  coordinator_phone?: string | null;
  members: Member[];
  guardian_name: string | null; // independent teams
  guardian_phone: string | null;
  heard_from?: string | null;
  needs_members?: boolean | null;
  confirmations?: string[];
  consent: boolean;
  created_at?: string;
};

export type Settings = {
  palette?: string;
  brand?: string;
  headline?: string;
  tagline?: string;
  galleryStyle?: string; // curved gallery preset id
  contactEmail?: string;
  sponsorEmail?: string;
  theme?: string; // JSON, see src/config/theme.ts
  logoUrl?: string; // optional uploaded logo mark
  iconUrl?: string; // optional browser-tab icon (square); falls back to the logo
  logoHasName?: string; // 'true' when the uploaded logo already contains the name (text is hidden)
  savedPalettes?: string;
  // home page display (Admin → Settings / Sponsors); strings because settings are key/value text
  showGallery?: string; // 'false' hides the gallery section
  showSponsorRing?: string;
  showPartnerRing?: string;
  sponsorRingLabel?: string;
  partnerRingLabel?: string;
  openSlots?: string; // JSON list of tiers shown as "Your logo here" cards, e.g. ["title","powered","gold"] // JSON list of the admin's own palettes
};

export type RequestTier = SponsorTier | 'not-sure';
export type RequestStatus = 'new' | 'contacted' | 'accepted' | 'declined';

/** Sent from the "Become a partner" form; only admins can read these. */
export type SponsorRequest = {
  id?: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string | null;
  website: string | null;
  tier_interest: RequestTier;
  message: string | null;
  status?: RequestStatus;
  notified_at?: string | null;
  created_at?: string;
};

/** A "Your logo here" card: where it sits (tier) and an optional custom name. */
export type OpenSlot = { tier: SponsorTier; label?: string };
