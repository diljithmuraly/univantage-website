import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import YouTube from '@/components/YouTube';
import { getContent, getPageData } from '@/lib/content';
import { rich } from '@/lib/rich';

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return { title: site.gallery.seoTitle, description: site.gallery.text };
}

export default async function Gallery() {
  const { site, country, destinations } = await getPageData();
  const g = site.gallery;
  const photos = g.photos as { image: string; caption: string; destination: string; year: string }[];
  const videos = g.videos as { youtube: string; title: string }[];
  const ig = site.global.social?.instagram;
  return (
    <Shell site={site} country={country} destinations={destinations} solidHeader>
      <section className="sec" style={{ paddingTop: 80, paddingBottom: 60 }}>
        <p className="eyebrow">{g.eyebrow}</p>
        <h1 className="serif h1" style={{ marginBottom: 30 }}>{rich(g.title)}</h1>
        <p className="muted" style={{ maxWidth: 620, margin: 0 }}>{g.text}</p>
      </section>
      {videos.length > 0 && (
        <section style={{ padding: '0 6% 80px' }}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 20 }}>
            {videos.map((v, i) => <YouTube key={i} url={v.youtube} title={v.title} />)}
          </div>
        </section>
      )}
      <section style={{ padding: '0 6% 100px' }}>
        {photos.length ? (
          <div style={{ columnWidth: 320, columnGap: 16 }}>
            {photos.map((p, i) => (
              <figure key={i} style={{ breakInside: 'avoid', margin: '0 0 16px', borderRadius: 18, overflow: 'hidden', position: 'relative', background: 'var(--wash)' }}>
                <img src={p.image} alt={p.caption || ''} loading="lazy" style={{ width: '100%', height: 'auto' }} />
                {(p.caption || p.destination) && (
                  <figcaption style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '30px 18px 14px', color: 'var(--paper)', fontSize: 13, background: 'linear-gradient(0deg, rgba(23,42,58,.75), transparent)' }}>
                    {p.caption}{p.destination ? ` · ${p.destination}` : ''}{p.year ? ` ${p.year}` : ''}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        ) : !videos.length ? (
          <p className="acc-card muted" style={{ maxWidth: 620 }}>Photos and films from our 2027 programs will appear here.</p>
        ) : null}
        {ig && <p style={{ marginTop: 40 }}><a className="textlink" href={ig} target="_blank" rel="noopener">{g.instagramNote} Instagram ↗</a></p>}
      </section>
    </Shell>
  );
}
