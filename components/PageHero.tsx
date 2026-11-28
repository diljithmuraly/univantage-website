import { rich } from '@/lib/rich';

export default function PageHero({ eyebrow, title, text, cta, href, image, position }: { eyebrow: string; title: string; text: string; cta: string; href: string; image: string; position?: string }) {
  return (
    <section className="hero" style={{ height: '92vh', maxHeight: 1100 }}>
      <img className="hero-media" src={image} alt="" style={{ objectPosition: position || 'center' }} />
      <div className="hero-shade" />
      <div className="hero-copy" style={{ top: '26%' }}>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="serif h1" style={{ fontSize: 'clamp(52px, 7.2vw, 104px)' }}>{rich(title)}</h1>
        <p className="hero-text">{rich(text)}</p>
        <a className="hero-cta" href={href}>{cta}</a>
      </div>
    </section>
  );
}
