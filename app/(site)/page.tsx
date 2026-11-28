import Link from 'next/link';
import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import { FilmFrame, Marquee } from '@/components/Interactive';
import { getPageData, getContent } from '@/lib/content';
import { rich } from '@/lib/rich';

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return { title: site.home.seoTitle, description: site.home.seoDescription };
}

export default async function Home() {
  const { site, country, destinations } = await getPageData();
  const h = site.home;
  return (
    <Shell site={site} country={country} destinations={destinations}>
      <section className="hero">
        <video className="hero-media" src={h.hero.video} poster={h.hero.poster} autoPlay muted loop playsInline aria-label="Film of the destinations" />
        <div className="hero-shade" />
        <div className="hero-copy">
          <p className="eyebrow">{h.hero.eyebrow}</p>
          <h1 className="serif h1">{rich(h.hero.title)}</h1>
          <p className="hero-text">{rich(h.hero.text)}</p>
          <a className="hero-cta" href="#destinations">{h.hero.cta}</a>
          <p className="hero-line">
            {country.cities.length ? (
              <>Departing from <strong>{country.name}</strong> · {country.window}<br />Group flights from {country.cities.join(' · ')} · from {country.fee}</>
            ) : (
              <>Joining from abroad · {country.window}<br />Fees from {country.fee} · flights arranged with your adviser</>
            )}
          </p>
        </div>
        <span className="hero-caption">{h.hero.caption}</span>
      </section>

      <FilmFrame video={h.film.video} poster={h.film.poster} alt="Aerial film over a waterfront city at dusk" caption={h.film.caption}>
        <p className="eyebrow">{h.film.eyebrow}</p>
        <h2 className="serif" style={{ fontSize: 'clamp(52px, 8vw, 116px)', marginBottom: 24 }}>{rich(h.film.title)}</h2>
        <p style={{ fontSize: 18, margin: 0 }}>{rich(h.film.text)}</p>
      </FilmFrame>

      <section id="experience" className="sec" style={{ paddingBottom: 95 }}>
        <p className="eyebrow">{h.intro.eyebrow}</p>
        <p className="manifesto">{rich(h.intro.text)}</p>
        <div className="row" style={{ marginTop: 55 }}>
          <p style={{ maxWidth: 560, margin: 0 }}>{h.intro.subtext}</p>
          <a className="textlink" href="#rhythm">{h.intro.link}</a>
        </div>
      </section>

      <section aria-label="Our experience in numbers" className="sec tight">
        <p className="eyebrow">{h.statsEyebrow}</p>
        <div className="grid g4">
          {h.stats.map((s, i) => (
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

      <section id="why" className="sec" style={{ paddingBottom: 110 }}>
        <div className="split end" style={{ marginBottom: 70 }}>
          <div><p className="eyebrow">{h.why.eyebrow}</p><h2 className="serif h2">{rich(h.why.title)}</h2></div>
          <p className="muted" style={{ margin: 0, maxWidth: 520 }}>{h.why.text}</p>
        </div>
        <div className="grid g3">
          {h.why.items.map((u, i) => (
            <div className="ruled" key={i} style={{ gap: 10, paddingTop: 22 }}>
              <span className="usp-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="usp-title">{u.title}</span>
              <span className="usp-text">{u.text}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ margin: '50px 0 0', fontSize: 12 }}>{h.why.footnote}</p>
      </section>

      <Marquee eyebrow={h.universities.eyebrow} items={h.universities.items} note={h.universities.note} />

      <section id="rhythm" className="sec split">
        <div className="sticky-head">
          <p className="eyebrow">{h.rhythm.eyebrow}</p>
          <h2 className="serif h2" style={{ marginBottom: 35 }}>{rich(h.rhythm.title)}</h2>
          <p style={{ margin: 0 }}>{rich(h.rhythm.text)}</p>
        </div>
        <div className="list">
          {h.rhythm.items.map((r, i) => (
            <details key={i} open={i === 0}>
              <summary>{r.title} <span className="tag">{r.tag}</span></summary>
              <p>{r.text}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="sec dark center on-dark" style={{ padding: '110px 6%' }}>
        <p className="eyebrow">{h.quote.eyebrow}</p>
        <h2 className="serif h2" style={{ marginBottom: 40 }}>{rich(h.quote.title)}</h2>
        <a className="pill gold" href="#destinations">{h.quote.cta}</a>
      </section>

      <section id="destinations" style={{ padding: '120px 5% 100px' }}>
        <div className="center" style={{ marginBottom: 95 }}>
          <p className="eyebrow">{h.collection.eyebrow}</p>
          <h2 className="serif h1" style={{ marginBottom: 30 }}>{rich(h.collection.title)}</h2>
          <p className="muted" style={{ margin: 0 }}>{rich(h.collection.text)}</p>
        </div>
        <div style={{ position: 'relative' }}>
          {destinations.map((d) => (
            <Link key={d.slug} href={`/destinations/${d.slug}`} className="dest">
              <img src={d.data.cardImage} alt={d.data.hero.alt} loading="lazy" />
              <span className="dest-shade" />
              <span className="dest-top">THE SUMMER ABROAD COLLECTION <span>2027</span></span>
              <span className="serif dest-name">{d.data.name}</span>
              <span className="dest-foot">
                <span>{d.data.subject}<small>{d.data.tagline}</small></span>
                <span className="round">Explore</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  );
}
