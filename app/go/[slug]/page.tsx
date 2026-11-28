import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Lockup } from '@/components/Shell';
import LeadForm from '@/components/LeadForm';
import { getContent, getPageData, feeFor, whatsappLink } from '@/lib/content';
import { rich, plain } from '@/lib/rich';

type Params = { params: Promise<{ slug: string }> };

// Ad landing pages: /go/singapore etc. Kept out of search results; built for one action, the enquiry.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { destinations } = await getContent();
  const d = destinations.find((x) => x.slug === slug);
  return d ? { title: `${d.data.name} summer program for Grades 9–12 | Univantage`, description: plain(d.data.overview.text).slice(0, 160), robots: { index: false, follow: false } } : {};
}

export default async function Landing({ params }: Params) {
  const { slug } = await params;
  const { site, country, destinations } = await getPageData();
  const dest = destinations.find((d) => d.slug === slug);
  if (!dest) notFound();
  const d = dest.data;
  const { fee, note } = feeFor(d, country);
  const wa = whatsappLink(country.whatsapp);

  return (
    <main>
      <header className="site-header">
        <Lockup />
        <a className="enquire" href={wa} target={wa.startsWith('http') ? '_blank' : undefined} rel="noopener">WhatsApp us</a>
      </header>
      <section className="hero" style={{ height: 'auto', minHeight: '100vh', maxHeight: 'none' }}>
        <img className="hero-media" src={d.hero.image} alt={d.hero.alt} style={{ objectPosition: d.hero.position }} />
        <div className="hero-shade" />
        <div className="split" style={{ position: 'relative', zIndex: 1, padding: '150px 6% 80px', alignItems: 'center' }}>
          <div className="on-dark">
            <p className="eyebrow">SUMMER 2027 · GRADES 9–12 · 10 DAYS</p>
            <h1 className="serif" style={{ fontSize: 'clamp(46px, 6.4vw, 92px)', marginBottom: 24 }}>{rich(d.hero.title)}</h1>
            <p style={{ fontSize: 17, lineHeight: 1.7, maxWidth: 520 }}>{d.subject} in {d.name}, with university faculty, an industry visit, a capstone project and a certificate.</p>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 20, marginTop: 36, maxWidth: 560 }}>
              <div className="ruled"><span className="small">From</span><span className="serif" style={{ fontSize: 28 }}>{fee}</span><span className="small" style={{ opacity: 0.8 }}>{note}</span></div>
              <div className="ruled"><span className="small">Dates</span><span style={{ fontSize: 16 }}>{country.window}</span></div>
              <div className="ruled"><span className="small">Host</span><span style={{ fontSize: 16 }}>{d.university}</span></div>
            </div>
          </div>
          <LeadForm interest={d.name} cities={country.cities} thanks={site.global.enquiry.thanks} page={`landing:${slug}`} />
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 100, paddingBottom: 90 }}>
        <p className="eyebrow">WHAT’S INCLUDED</p>
        <div className="grid g3">
          {site.home.why.items.slice(0, 6).map((u, i) => (
            <div className="ruled" key={i} style={{ gap: 10, paddingTop: 22 }}>
              <span className="usp-num">{String(i + 1).padStart(2, '0')}</span><span className="usp-title">{u.title}</span><span className="usp-text">{u.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sec dark on-dark" style={{ padding: '100px 6%' }}>
        <div className="split">
          <div><p className="eyebrow">THE TEN DAYS</p><h2 className="serif h3">Day by day.<br /><em>Idea by idea.</em></h2></div>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {d.days.items.map((x, i) => (
              <li key={i} style={{ display: 'flex', gap: 20, padding: '14px 0', borderTop: '1px solid rgba(217,190,135,.35)' }}>
                <span style={{ color: 'var(--gold)', minWidth: 54, fontSize: 13 }}>Day {i + 1}</span><span>{x.title}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec split">
        <div><p className="eyebrow">QUESTIONS</p><h2 className="serif h3">What parents<br /><em>ask first.</em></h2></div>
        <div className="list">
          {d.faqs.slice(0, 5).map((q, i) => <details key={i}><summary>{q.q}<span className="tag" aria-hidden="true">+</span></summary><p>{q.a}</p></details>)}
        </div>
      </section>

      <section className="center" style={{ padding: '40px 6% 110px' }}>
        <a href="#lead" className="pill">Get the program guide and fees</a>
        <p className="small muted" style={{ marginTop: 22 }}><Link href={`/destinations/${slug}`} className="textlink">See the full {d.name} program</Link></p>
      </section>
      <footer className="site-footer"><span>{site.global.footer[0]}</span><span>{site.global.address}</span></footer>
    </main>
  );
}
