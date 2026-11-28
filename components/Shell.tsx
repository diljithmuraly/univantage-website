import type { ReactNode } from 'react';
import Link from 'next/link';
import { UiProvider, OpenButton } from './ui';
import Dialogs from './Dialogs';
import { rich } from '@/lib/rich';
import { getPreview, whatsappLink, type Country, type Destination, type Site } from '@/lib/content';

type Props = { site: Site; country: Country; destinations: Destination[]; children: ReactNode; solidHeader?: boolean; hideTalk?: boolean };

const WaIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" fill="none" stroke="#D9BE87" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M8.8 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .5.4l.7 1.6c.1.3 0 .5-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.8 1.4 1.8 2.3 2.2.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.3.6-.1.7-.8 1.4-1.6 1.5-1 .1-2.7-.4-4.3-2-1.6-1.6-2.2-3.3-2-4.1Z" fill="#D9BE87" />
  </svg>
);

export function Lockup({ dark }: { dark?: boolean }) {
  return (
    <Link href="/" className="lockup" aria-label="Summer Abroad by Univantage">
      <img src={dark ? "/media/logo-ink.png" : "/media/logo-white.png"} alt="Univantage" width={148} height={26} />
      <span style={{ borderColor: dark ? 'rgba(23,42,58,.3)' : 'rgba(247,242,232,.5)' }}>SUMMER<br />ABROAD</span>
    </Link>
  );
}

export default async function Shell({ site, country, destinations, children, solidHeader, hideTalk }: Props) {
  const preview = await getPreview();
  const g = site.global;
  const t = g.talk;
  const wa = whatsappLink(country.whatsapp);
  return (
    <UiProvider>
      {preview && (
        <a href="/admin" className="preview-bar">Staff preview: you are seeing the site as a visitor from <b>{country.name}</b>. Change or stop in the editor →</a>
      )}
      <header className={`site-header${solidHeader ? ' solid' : ''}`}>
        <Lockup dark={solidHeader} />
        <nav className="nav" aria-label="Main navigation">
          {g.nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <Link href="/account" className="nav-signin">Sign in</Link>
          <OpenButton kind="enquiry" className="enquire">{g.planButton}</OpenButton>
        </div>
      </header>

      <main id="top">{children}</main>

      {!hideTalk && (
        <section id="talk" className="sec wash">
          <div className="split end" style={{ marginBottom: 60 }}>
            <div><p className="eyebrow">{t.eyebrow}</p><h2 className="serif h3">{rich(t.title)}</h2></div>
            <p className="muted" style={{ margin: 0, maxWidth: 520 }}>{t.text}</p>
          </div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
            <a className="talk" href={wa} target={wa.startsWith('http') ? '_blank' : undefined} rel="noopener">
              <span className="k">WHATSAPP</span><span className="serif" style={{ fontSize: 40 }}>{t.whatsappTitle}</span>
              <span className="muted" style={{ fontSize: 15 }}>{t.whatsappText} WhatsApp {country.whatsapp}.</span><span className="go">Open WhatsApp</span>
            </a>
            <OpenButton kind="call" className="talk">
              <span className="k">FREE COUNSELLING CALL</span><span className="serif" style={{ fontSize: 40 }}>{t.callTitle}</span>
              <span className="muted" style={{ fontSize: 15 }}>{t.callText}</span><span className="go">Book a time</span>
            </OpenButton>
            <OpenButton kind="session" className="talk">
              <span className="k">FREE ONLINE INFO SESSION</span><span className="serif" style={{ fontSize: 40 }}>{t.sessionTitle}</span>
              <span className="muted" style={{ fontSize: 15 }}>{t.sessionText}</span><span className="go">Choose a session</span>
            </OpenButton>
          </div>
        </section>
      )}

      <section className="center" style={{ padding: '130px 6% 45px' }}>
        <p className="eyebrow">{g.closing.eyebrow}</p>
        <OpenButton kind="enquiry" className="serif closing">{rich(g.closing.title)}</OpenButton>
        <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 40, alignItems: 'center', textAlign: 'left' }}>
          <Lockup dark />
          <p className="small" style={{ margin: 0 }}>{rich(g.closing.tagline)}</p>
          <a href="#top" className="small">Back to the beginning</a>
        </div>
      </section>
      <nav className="site-footer" aria-label="More" style={{ borderTop: '1px solid var(--line)', fontSize: 13, justifyContent: 'flex-start', gap: '14px 30px' }}>
        <Link href="/find-your-program">Find your program</Link>
        <Link href="/gallery">Gallery</Link>
        <Link href="/partner-schools">Partner schools</Link>
        <Link href="/care-and-safety">Care &amp; safety</Link>
        <Link href="/account">Sign in</Link>
        <Link href="/account/register">Register your school</Link>
        {Object.entries(g.social || {}).filter(([, v]) => v).map(([k, v]) => <a key={k} href={v as string} target="_blank" rel="noopener">{k[0].toUpperCase() + k.slice(1)} ↗</a>)}
      </nav>
      <footer className="site-footer">
        {g.footer.map((f, i) => <span key={i}>{f}</span>)}
        <span>{g.address}</span>
      </footer>

      <a className="wa" href={wa} target={wa.startsWith('http') ? '_blank' : undefined} rel="noopener" aria-label="Chat with us on WhatsApp">
        <WaIcon /><span>WhatsApp {country.whatsapp}</span>
      </a>

      <Dialogs
        countryName={country.name}
        timezone={country.timezone}
        cities={country.cities}
        destinations={destinations.map((d) => ({ slug: d.slug, name: d.data.name }))}
        sessions={g.sessions}
        callTimes={g.callTimes}
        enquiry={g.enquiry}
      />
    </UiProvider>
  );
}
