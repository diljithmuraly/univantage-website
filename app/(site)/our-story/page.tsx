import Link from 'next/link';
import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import PageHero from '@/components/PageHero';
import { getContent, getPageData } from '@/lib/content';
import { rich } from '@/lib/rich';

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return { title: site.about.seoTitle };
}

const ROMAN = ['I.', 'II.', 'III.', 'IV.', 'V.', 'VI.'];

export default async function OurStory() {
  const { site, country, destinations } = await getPageData();
  const a = site.about;
  return (
    <Shell site={site} country={country} destinations={destinations}>
      <PageHero {...a.hero} href="#principles" />

      <section className="sec" style={{ paddingBottom: 95 }}>
        <p className="eyebrow">{a.intro.eyebrow}</p>
        <p className="manifesto">{rich(a.intro.text)}</p>
      </section>

      <section aria-label="Our experience in numbers" className="sec tight">
        <p className="eyebrow">{site.home.statsEyebrow}</p>
        <div className="grid g4">
          {site.home.stats.map((s, i) => (
            <div className="ruled" key={i}>
              <strong className="stat-num" aria-label={`${s.value}${s.suffix}`}>
                <span className="count" style={{ ['--to' as string]: s.value }} aria-hidden="true" />
                <span aria-hidden="true">{s.suffix}</span>
              </strong>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="principles" className="sec dark on-dark" style={{ padding: '120px 6%' }}>
        <p className="eyebrow">{a.principles.eyebrow}</p>
        <h2 className="serif h2" style={{ marginBottom: 70 }}>{rich(a.principles.title)}</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
          {a.principles.items.map((p, i) => (
            <div className="ruled" key={i} style={{ gap: 12, paddingTop: 22 }}>
              <span className="serif" style={{ fontSize: 26, color: 'var(--gold)' }}>{ROMAN[i] || ''}</span>
              <span style={{ fontSize: 21 }}>{p.title}</span>
              <span style={{ fontSize: 15, color: 'rgba(247,242,232,.72)', lineHeight: 1.65 }}>{p.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sec split">
        <div className="sticky-head">
          <p className="eyebrow">{a.universities.eyebrow}</p>
          <h2 className="serif h3" style={{ marginBottom: 30 }}>{rich(a.universities.title)}</h2>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>{a.universities.text}</p>
        </div>
        <div>
          {destinations.map((d, i) => (
            <Link key={d.slug} href={`/destinations/${d.slug}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20, padding: '28px 0', borderTop: '1px solid var(--line)', borderBottom: i === destinations.length - 1 ? '1px solid var(--line)' : 'none' }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="serif" style={{ fontSize: 34 }}>{d.data.university}</span><span className="small muted">{d.data.city}</span></span>
              <span className="small" style={{ color: 'var(--bronze)', whiteSpace: 'nowrap' }}>{d.data.subject} →</span>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ position: 'relative', height: '80vh', minHeight: 560, overflow: 'hidden', color: 'var(--paper)', display: 'flex', alignItems: 'flex-end' }}>
        <img className="hero-media" src={a.quote.image} alt="" />
        <div className="frame-shade" />
        <figure style={{ position: 'relative', margin: 0, padding: '0 6% 70px', maxWidth: 1100 }}>
          <blockquote className="serif" style={{ margin: '0 0 22px', fontSize: 'clamp(36px, 4.6vw, 64px)', lineHeight: 1.05 }}>{a.quote.text}</blockquote>
          <figcaption style={{ fontSize: 12, letterSpacing: '.17em' }}>{a.quote.by}</figcaption>
        </figure>
      </section>

      <section className="sec" style={{ padding: '120px 6%' }}>
        <div className="row" style={{ marginBottom: 50 }}>
          <div><p className="eyebrow">{a.schools.eyebrow}</p><h2 className="serif h3">{rich(a.schools.title)}</h2></div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14 }}>
          {(a.schools.logos.length ? a.schools.logos : (site.partners.schools as { logo: string }[]).map((x) => x.logo).filter(Boolean).length ? (site.partners.schools as { logo: string }[]).map((x) => x.logo).filter(Boolean) : Array.from({ length: 12 }, () => '')).map((src: string, i: number) => (
            <span className="logo-tile" key={i}>{src ? <img src={src} alt="Partner school logo" /> : '[School logo]'}</span>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 24 }}>{a.schools.note} <Link href="/partner-schools" className="textlink">See all partner schools</Link></p>
      </section>
    </Shell>
  );
}
