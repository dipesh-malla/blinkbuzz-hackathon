import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Nav from '../components/Nav';
import Loader from '../components/Loader';
import Hero from '../sections/Hero';
import HowItWorks from '../sections/HowItWorks';
import Tracks from '../sections/Tracks';
import Editions from '../sections/Editions';
import Showcase from '../sections/Showcase';
import Gallery from '../sections/Gallery';
import Sponsors from '../sections/Sponsors';
import Faq from '../sections/Faq';
import Register from '../sections/Register';
import Footer from '../sections/Footer';
import { About, Challenges, Contact, FactsStrip, Judging, PartnerWithUs, Prizes, RegisterBand, Safety, Schedule, useShown, useTone, WhoCanJoin } from '../sections/EventInfo';
import KeyDatesTimeline from '../sections/KeyDatesTimeline';
import Moments from '../sections/Moments';
import { SectionsSkeleton } from '../components/Skeleton';
import { scrollToId, useSmoothScroll } from '../hooks/useSmoothScroll';
import { hasWebGL, useMediaQuery } from '../hooks/usePalette';
import { settingOn, useSite } from '../lib/store';
import { SITE_URL, OG_IMAGE, useSeo } from '../lib/seo';
import { fillTokens, filledDetails, formatDate } from '../lib/data';

const SharedCanvas = lazy(() => import('../components/three/SharedCanvas'));

export default function Home() {
  useSmoothScroll();
  const { loading, error, current, faqs, settings, brand } = useSite();
  useSeo({
    title: current?.starts_at ? `${brand} Hackathon | ${formatDate(current.starts_at)}, ${current.venue?.split(' (')[0] ?? 'Nepal'}` : `${brand} | Hackathon in Nepal`,
    description:
      filledDetails(current).about?.trim()
        ? `${brand}${filledDetails(current).fullName ? ` (${filledDetails(current).fullName})` : ''}: ${filledDetails(current).about!.split('\n')[0]}`.slice(0, 300)
        : `${brand} is a hackathon series in Nepal.`,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ...(faqs.length
          ? [
              {
                '@type': 'FAQPage',
                mainEntity: faqs.map((f) => ({ '@type': 'Question', name: fillTokens(f.question, current), acceptedAnswer: { '@type': 'Answer', text: fillTokens(f.answer, current) } })),
              },
            ]
          : []),
        ...(current?.starts_at
          ? [
              {
                '@type': 'Event',
                name: `${brand} ${current.title}`,
                description: `${current.audience}. ${current.venue ?? 'Kathmandu'}, ${formatDate(current.starts_at)}.`,
                startDate: current.starts_at,
                endDate: current.ends_at ?? current.starts_at,
                eventStatus: 'https://schema.org/EventScheduled',
                eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
                image: [OG_IMAGE],
                url: `${SITE_URL}/edition/${current.slug}/`,
                location: { '@type': 'Place', name: current.venue ?? 'Kathmandu', address: { '@type': 'PostalAddress', addressLocality: 'Kathmandu', addressCountry: 'NP' } },
                organizer: { '@type': 'Organization', name: current.details?.organiser || brand, url: SITE_URL },
                offers: { '@type': 'Offer', price: current.fee_npr, priceCurrency: 'NPR', availability: 'https://schema.org/InStock', url: `${SITE_URL}/#register` },
              },
            ]
          : []),
      ],
    },
  });
  const show = useShown();
  const toneOf = useTone();
  /** wrap a section in its background mood; deep green is the page itself */
  const T = (id: string, node: React.ReactNode) => {
    const t = toneOf(id);
    return t === 'dark' ? node : <div data-tone={t}>{node}</div>;
  };
  const { hash } = useLocation();
  const [gl] = useState(hasWebGL);
  const mobile = useMediaQuery('(max-width: 767px)');

  useEffect(() => {
    if (loading) return;
    // content height changes once data arrives: re-measure scroll triggers
    const t = setTimeout(() => {
      ScrollTrigger.refresh();
      if (hash) scrollToId(hash.slice(1));
    }, 150);
    return () => clearTimeout(t);
  }, [loading, hash]);

  return (
    <>
      <Loader />
      <Nav />
      <main className="relative z-[1]">
        <Hero />
        {error && <div className="wrap py-6 text-[14px] text-[#ff6b6b]">Couldn’t load the latest event data ({error}). Please refresh.</div>}
        {loading && !error && <SectionsSkeleton />}
        {!loading && (
          <>
            {show('facts') && <FactsStrip />}
            {show('about') && T('about', <About />)}
            {show('who') && <WhoCanJoin waveTo={show('how') ? '#f4f2e9' : undefined} />}
            {show('how') && <HowItWorks gl={gl} waveTo={show('challenges') ? '#dde8dd' : undefined} />}
            {show('challenges') && <Challenges />}
            {show('tracks') && T('tracks', <Tracks />)}
            {show('moments') && <Moments />}
            {show('dates') && <KeyDatesTimeline />}
            {show('schedule') && T('schedule', <Schedule />)}
            {show('judging') && T('judging', <Judging />)}
            {show('prizes') && <Prizes />}
            {show('safety') && T('safety', <Safety />)}
            {show('orbit') && <Editions />}
            {show('showcase') && T('showcase', <Showcase />)}
            {settingOn(settings.showGallery) && <Gallery />}
            {show('faq') && T('faq', <Faq />)}
            {show('sponsors') && T('sponsors', <Sponsors />)}
            {show('partner') && T('partner', <PartnerWithUs />)}
            {show('cta') && <RegisterBand />}
            {show('register') && <Register gl={gl} />}
            {show('contact') && T('contact', <Contact />)}
          </>
        )}
      </main>
      <div className="relative z-[1]">
        <Footer />
      </div>
      {gl && !loading && (
        <Suspense fallback={null}>
          <SharedCanvas lowPower={mobile} />
        </Suspense>
      )}
    </>
  );
}
