import type { Metadata } from 'next';
import Link from 'next/link';
import Shell from '@/components/Shell';
import { getContent, getPageData } from '@/lib/content';
import { rich } from '@/lib/rich';

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return { title: site.partners.seoTitle, description: site.partners.text };
}

export default async function PartnerSchools() {
  const { site, country, destinations } = await getPageData();
  const p = site.partners;
  const schools = p.schools as { name: string; city: string; country: string; logo: string }[];
  const byCountry = schools.reduce<Record<string, typeof schools>>((a, s) => { (a[s.country || 'Other'] ||= []).push(s); return a; }, {});
  return (
    <Shell site={site} country={country} destinations={destinations} solidHeader>
      <section className="sec split end" style={{ paddingTop: 80, paddingBottom: 60 }}>
        <div><p className="eyebrow">{p.eyebrow}</p><h1 className="serif h1">{rich(p.title)}</h1></div>
        <div><p className="muted" style={{ margin: '0 0 28px' }}>{p.text}</p><Link className="pill" href="/account/register">{p.cta}</Link></div>
      </section>
      <section style={{ padding: '0 6% 110px' }}>
        {schools.some((s) => s.logo) && (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 60 }}>
            {schools.filter((s) => s.logo).map((s, i) => <span className="logo-tile" key={i}><img src={s.logo} alt={s.name} /></span>)}
          </div>
        )}
        {schools.length ? Object.entries(byCountry).map(([c, list]) => (
          <div key={c} style={{ marginBottom: 40 }}>
            <p className="eyebrow">{c.toUpperCase()}</p>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0 40px' }}>
              {list.map((s, i) => <span key={i} style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}>{s.name}{s.city ? <span className="muted small"> · {s.city}</span> : null}</span>)}
            </div>
          </div>
        )) : <p className="acc-card muted" style={{ maxWidth: 620 }}>Our partner school list is being updated.</p>}
      </section>
    </Shell>
  );
}
