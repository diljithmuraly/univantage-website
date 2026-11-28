import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import PageHero from '@/components/PageHero';
import { OpenButton } from '@/components/ui';
import { getContent, getPageData } from '@/lib/content';
import { rich } from '@/lib/rich';

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return { title: site.care.seoTitle };
}

export default async function Care() {
  const { site, country, destinations } = await getPageData();
  const c = site.care;
  const docs = [...c.documents.items, { name: country.document.name, detail: country.document.detail, when: country.document.when }, c.documents.visa];
  return (
    <Shell site={site} country={country} destinations={destinations}>
      <PageHero {...c.hero} href="#journey" />

      <section id="journey" className="sec split">
        <div className="sticky-head">
          <p className="eyebrow">{c.steps.eyebrow}</p>
          <h2 className="serif h2" style={{ marginBottom: 30 }}>{rich(c.steps.title)}</h2>
          <p className="muted" style={{ margin: 0 }}>{c.steps.text}</p>
        </div>
        <div className="list">
          {c.steps.items.map((s, i) => (
            <details key={i} open={i === 0}>
              <summary style={{ justifyContent: 'flex-start', gap: 22, alignItems: 'baseline' }}><span className="num" style={{ minWidth: 30 }}>{String(i + 1).padStart(2, '0')}</span>{s.title}</summary>
              <p style={{ marginLeft: 52 }}>{s.text}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="sec dark on-dark" style={{ padding: '120px 6%' }}>
        <p className="eyebrow">{c.pillars.eyebrow}</p>
        <h2 className="serif h2" style={{ marginBottom: 70 }}>{rich(c.pillars.title)}</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '40px 48px' }}>
          {c.pillars.items.map((p, i) => (
            <div className="ruled" key={i} style={{ gap: 10, paddingTop: 22 }}>
              <span style={{ fontSize: 21 }}>{p.title}</span>
              <span style={{ fontSize: 15, color: 'rgba(247,242,232,.72)', lineHeight: 1.65 }}>{p.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="documents" className="sec">
        <div className="center" style={{ marginBottom: 60 }}>
          <p className="eyebrow">{c.documents.eyebrow}</p>
          <h2 className="serif h2" style={{ marginBottom: 26 }}>{rich(c.documents.title)}</h2>
          <p className="muted" style={{ margin: 0 }}>Our visa team confirms the final list after booking.</p>
        </div>
        <div style={{ maxWidth: 1000, margin: '0 auto', borderTop: '1px solid var(--line)' }}>
          {docs.map((d, i) => (
            <div key={i} className="row" style={{ padding: '24px 0', borderBottom: '1px solid var(--line)', alignItems: 'flex-start', gap: 16 }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 400px' }}><span style={{ fontSize: 19 }}>{d.name}</span><span className="muted" style={{ fontSize: 14 }}>{d.detail}</span></span>
              <span className="small" style={{ color: 'var(--bronze)' }}>{d.when}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sec wash" style={{ padding: '120px 6%' }}>
        <div className="split">
          <div>
            <p className="eyebrow">{c.payments.eyebrow}</p>
            <h2 className="serif h4" style={{ marginBottom: 40 }}>{rich(c.payments.title)}</h2>
            <div className="ruled" style={{ borderTopColor: 'rgba(23,42,58,.25)' }}><span style={{ fontSize: 18 }}>In {country.currency}</span><span className="muted" style={{ fontSize: 14 }}>{country.paymentShort}</span></div>
            <div className="ruled" style={{ borderTopColor: 'rgba(23,42,58,.25)', marginTop: 20 }}><span style={{ fontSize: 18 }}>Departures</span><span className="muted" style={{ fontSize: 14 }}>{country.window}{country.cities.length ? ` · group flights from ${country.cities.join(', ')}` : ''}</span></div>
            <p className="muted" style={{ fontSize: 14, margin: '20px 0 0' }}>{c.payments.note}</p>
          </div>
          <div>
            <p className="eyebrow">{c.refunds.eyebrow}</p>
            <h2 className="serif h4" style={{ marginBottom: 40 }}>{rich(c.refunds.title)}</h2>
            {c.refunds.items.map((r, i) => (
              <div key={i} style={{ borderTop: '1px solid rgba(23,42,58,.25)', padding: '20px 0', display: 'flex', justifyContent: 'space-between', gap: 20 }}>
                <span>{r.when}</span><span style={{ fontSize: 15, color: 'var(--bronze)', textAlign: 'right' }}>{r.refund}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec split">
        <div className="sticky-head">
          <p className="eyebrow">{c.faqs.eyebrow}</p>
          <h2 className="serif h3" style={{ marginBottom: 30 }}>{rich(c.faqs.title)}</h2>
          <div className="muted" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15 }}>
            <span>{site.global.address}</span>
            <span>{country.email} · WhatsApp {country.whatsapp}</span>
          </div>
          <OpenButton kind="enquiry" className="pill" style={{ marginTop: 28 }}>Talk to an adviser</OpenButton>
        </div>
        <div className="list">
          {c.faqs.items.map((q, i) => (
            <details key={i}>
              <summary>{q.q}<span className="tag" aria-hidden="true">+</span></summary>
              <p>{q.a}</p>
            </details>
          ))}
        </div>
      </section>
    </Shell>
  );
}
