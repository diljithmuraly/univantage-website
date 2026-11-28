import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import { DatesFees } from '@/components/Interactive';
import { OpenButton } from '@/components/ui';
import { getContent, getPageData, feeFor } from '@/lib/content';
import { rich, plain } from '@/lib/rich';
import JsonLd from '@/components/JsonLd';
import { SITE_URL } from '@/lib/site-url';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { destinations } = await getContent();
  const d = destinations.find((x) => x.slug === slug);
  if (!d) return {};
  const description = plain(d.data.overview.text).slice(0, 160);
  const image = d.data.hero.image || d.data.cardImage;
  return {
    title: d.data.seoTitle,
    description,
    alternates: { canonical: `/destinations/${slug}` },
    openGraph: { title: d.data.seoTitle, description, url: `/destinations/${slug}`, images: image ? [{ url: image }] : undefined }
  };
}

export default async function DestinationPage({ params }: Params) {
  const { slug } = await params;
  const { site, country, destinations } = await getPageData();
  const dest = destinations.find((d) => d.slug === slug);
  if (!dest) notFound();
  const d = dest.data;
  const { fee, note } = feeFor(d, country);
  const others = destinations.filter((x) => x.slug !== slug);
  const facts = d.facts.map((f) => (f.k === 'From' ? { ...f, v: country.cities.length ? country.cities.join(' · ') : 'Your nearest hub' } : f));

  return (
    <Shell site={site} country={country} destinations={destinations}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: `${d.name}: ${plain(d.subject || '')}`.replace(/: $/, ''),
        description: plain(d.overview.text).slice(0, 300),
        url: `${SITE_URL}/destinations/${slug}`,
        image: (d.hero.image || d.cardImage) ? SITE_URL + (d.hero.image || d.cardImage) : undefined,
        educationalLevel: 'Grades 9–12',
        provider: { '@type': 'Organization', name: 'Univantage', url: SITE_URL },
        hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'onsite', location: { '@type': 'Place', name: `${plain(d.university || '')}, ${plain(d.city || d.name)}` }, duration: 'P10D' }
      }} />
      <section className="hero">
        {d.hero.video ? (
          <video className="hero-media" src={d.hero.video} poster={d.hero.image} autoPlay muted loop playsInline aria-label={d.hero.alt} style={{ objectPosition: d.hero.position }} />
        ) : (
          <img className="hero-media" src={d.hero.image} alt={d.hero.alt} style={{ objectPosition: d.hero.position }} />
        )}
        <div className="hero-shade" />
        <div className="hero-copy">
          <p className="eyebrow">{d.hero.eyebrow}</p>
          <h1 className="serif h1" style={{ fontSize: 'clamp(50px, 7vw, 100px)' }}>{rich(d.hero.title)}</h1>
          <p className="hero-text">{rich(d.hero.text)}</p>
          <div style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
            <a className="hero-cta" href="#dates">Reserve your place</a>
            <a href="#days" style={{ fontSize: 14, borderBottom: '1px solid rgba(247,242,232,.5)', paddingBottom: 5 }}>View the ten days</a>
          </div>
        </div>
        <div className="hero-facts">
          <span>10 days</span><span>Grades 9–12</span>
          <span>{country.cities.length ? `From ${country.cities.join(' · ')}` : 'International cohort'}</span>
          <span>Certificate on completion</span>
        </div>
      </section>

      <section id="overview" className="sec" style={{ paddingBottom: 95 }}>
        <p className="eyebrow">{d.overview.eyebrow}</p>
        <p className="manifesto">{rich(d.overview.text)}</p>
        <div className="grid gauto" style={{ marginTop: 80 }}>
          {facts.map((f, i) => (
            <div className="ruled" key={i}>
              <span className="muted" style={{ fontSize: 13, letterSpacing: '.04em' }}>{f.k}</span>
              <span className="serif" style={{ fontSize: 40, lineHeight: 1.1 }}>{f.v}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="days" className="sec split" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="sticky-head">
          <p className="eyebrow">THE TEN DAYS</p>
          <h2 className="serif h2" style={{ marginBottom: 35 }}>Day by day.<br /><em>Idea by idea.</em></h2>
          <p style={{ margin: '0 0 30px' }}>{d.days.intro}</p>
          <span className="small muted">An indicative plan. The confirmed schedule is shared before booking.</span>
        </div>
        <div className="list">
          {d.days.items.map((x, i) => (
            <details key={i} open={i === 0}>
              <summary style={{ alignItems: 'baseline' }}>
                <span style={{ display: 'flex', gap: 22, alignItems: 'baseline' }}><span className="num">Day {i + 1}</span>{x.title}</span>
                <span className="tag">{x.tag}</span>
              </summary>
              <p style={{ marginLeft: 74 }}>{x.text}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="film" style={{ marginTop: 0, height: '140vh' }}>
        <div className="frame">
          <img className="hero-media pan" src={d.capstone.image} alt="" />
          <div className="frame-shade" />
          <div className="frame-copy on-dark" style={{ bottom: '13%' }}>
            <p className="eyebrow">YOUR CAPSTONE</p>
            <h2 className="serif" style={{ fontSize: 'clamp(48px, 7.2vw, 104px)', marginBottom: 24 }}>{rich(d.capstone.title)}</h2>
            <p style={{ fontSize: 18, margin: 0, maxWidth: 560 }}>{d.capstone.text}</p>
          </div>
        </div>
      </section>

      <section className="sec dark on-dark" style={{ padding: '120px 6%' }}>
        <div className="split">
          <div>
            <p className="eyebrow">CARE, THROUGHOUT</p>
            <h2 className="serif h2" style={{ marginBottom: 30 }}>Every day,<br /><em>looked after.</em></h2>
            <p style={{ margin: 0, color: 'rgba(247,242,232,.75)', maxWidth: 460 }}>Confirmed provisions are shared with every family before booking.</p>
          </div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '36px 40px' }}>
            {d.care.map((c, i) => (
              <div className="ruled" key={i} style={{ paddingTop: 18 }}>
                <span style={{ fontSize: 19 }}>{c.title}</span>
                <span style={{ fontSize: 14, color: 'rgba(247,242,232,.7)', lineHeight: 1.6 }}>{c.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {((d as { faculty?: unknown[] }).faculty || []).length > 0 && (
        <section className="sec" style={{ borderTop: '1px solid var(--line)' }}>
          <p className="eyebrow">MEET THE FACULTY</p>
          <h2 className="serif h3" style={{ marginBottom: 50 }}>Learn from<br /><em>{d.university}.</em></h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 28 }}>
            {((d as { faculty?: { name: string; title: string; photo: string; bio: string }[] }).faculty || []).map((f, i) => (
              <div key={i} style={{ display: 'grid', gap: 10 }}>
                {f.photo && <img src={f.photo} alt={f.name} loading="lazy" style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: 18, filter: 'grayscale(.2)' }} />}
                <span className="serif" style={{ fontSize: 28 }}>{f.name}</span>
                <span className="small" style={{ color: 'var(--bronze)' }}>{f.title}</span>
                {f.bio && <span className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>{f.bio}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section id="dates" className="sec">
        <div className="center" style={{ marginBottom: 70 }}>
          <p className="eyebrow">DATES &amp; FEES</p>
          <h2 className="serif h2" style={{ marginBottom: 30 }}>Choose where<br /><em>your summer begins.</em></h2>
          <p className="muted" style={{ margin: 0 }}>{country.window}</p>
        </div>
        <DatesFees cities={country.cities} cohorts={country.cohorts} fee={fee} feeNote={note} interest={d.name} />
        <p className="center muted" style={{ margin: '40px 0 0', fontSize: 14 }}>{country.payment}</p>
      </section>

      <section style={{ padding: '0 6% 130px' }}>
        <div className="split" style={{ borderTop: '1px solid var(--line)', paddingTop: 70 }}>
          <div><p className="eyebrow">INCLUDED</p><h2 className="serif h4">One fee.<br /><em>Everything considered.</em></h2></div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0 40px' }}>
            {d.included.map((x, i) => <span key={i} style={{ padding: '18px 0', borderBottom: '1px solid var(--line)' }}>{x}</span>)}
          </div>
        </div>
      </section>

      <section id="questions" className="sec wash split" style={{ padding: '120px 6%' }}>
        <div className="sticky-head">
          <p className="eyebrow">QUESTIONS</p>
          <h2 className="serif h3" style={{ marginBottom: 30 }}>What families<br /><em>ask us first.</em></h2>
          <OpenButton kind="enquiry" className="textlink" interest={d.name}>Ask an adviser</OpenButton>
        </div>
        <div className="list">
          {d.faqs.map((q, i) => (
            <details key={i}>
              <summary>{q.q}<span className="tag" aria-hidden="true">+</span></summary>
              <p>{q.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section style={{ padding: '120px 5% 60px' }}>
        <div className="row" style={{ marginBottom: 50 }}>
          <div><p className="eyebrow">MORE WORLDS TO DISCOVER</p><h2 className="serif h3">Where else will<br /><em>curiosity take you?</em></h2></div>
          <Link className="textlink" href="/#destinations">See the full collection</Link>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {others.map((o) => (
            <Link key={o.slug} href={`/destinations/${o.slug}`} className="card">
              <img src={o.data.cardImage} alt={o.data.hero.alt} loading="lazy" />
              <span className="dest-shade" />
              <span className="card-copy"><span className="serif" style={{ fontSize: 40 }}>{o.data.name}</span><span className="small">{o.data.subject}</span></span>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  );
}
