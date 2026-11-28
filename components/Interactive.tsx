'use client';
import { useState, type ReactNode } from 'react';
import { useUi } from './ui';

/** Rounded film frame with a pause control. */
export function FilmFrame({ video, poster, alt, children, caption }: { video: string; poster: string; alt: string; children: ReactNode; caption?: string }) {
  const [on, setOn] = useState(true);
  return (
    <section className="film" id="film">
      <div className="frame">
        {video && on ? (
          <video className="hero-media" src={video} poster={poster} autoPlay muted loop playsInline aria-label={alt} />
        ) : (
          <img className="hero-media" src={poster} alt={alt} />
        )}
        <div className="frame-shade" />
        <div className="frame-copy on-dark">{children}</div>
        {caption && <span className="frame-caption">{caption}</span>}
        {video && <button type="button" className="film-btn" onClick={() => setOn(!on)}>{on ? 'Pause film' : 'Play film'}</button>}
      </div>
    </section>
  );
}

/** University logos marquee, monochrome. */
export function Marquee({ eyebrow, items, note }: { eyebrow: string; items: { mark: string; name: string; logo?: string }[]; note: string }) {
  const [paused, setPaused] = useState(false);
  const list = items.concat(items);
  return (
    <section id="universities" className={paused ? 'paused' : ''} style={{ padding: '70px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', overflow: 'hidden' }}>
      <div className="row" style={{ padding: '0 6%', alignItems: 'flex-start' }}>
        <p className="eyebrow">{eyebrow}</p>
        <button type="button" className="textlink" style={{ fontSize: 12 }} onClick={() => setPaused(!paused)}>{paused ? 'Play logos' : 'Pause logos'}</button>
      </div>
      <div className="marq-wrap">
        <div className="marq">
          {list.map((u, i) => (
            <div className="uni" key={i} aria-hidden={i >= items.length}>
              <div className="uni-mark">{u.logo ? <img src={u.logo} alt={u.name} /> : u.mark}</div>
              <span className="uni-name">{u.name}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="muted" style={{ margin: '25px 6% 0', fontSize: 12, maxWidth: 900 }}>{note}</p>
    </section>
  );
}

/** Departure city chips + cohorts on destination pages (cities are the visitor's own country only). */
export function DatesFees({ cities, cohorts, fee, feeNote, interest }: { cities: string[]; cohorts: { name: string; dates: string; seats: string }[]; fee: string; feeNote: string; interest: string }) {
  const [city, setCity] = useState(cities[0] || '');
  const { open } = useUi();
  return (
    <>
      {cities.length > 1 && (
        <div className="chips" role="radiogroup" aria-label="Departure city">
          {cities.map((c) => <button key={c} type="button" role="radio" aria-checked={c === city} className="chip" onClick={() => setCity(c)}>{c}</button>)}
        </div>
      )}
      <div style={{ maxWidth: 1100, margin: '0 auto', borderTop: '1px solid var(--line)' }}>
        {cohorts.map((b, i) => (
          <div className="cohort" key={i}>
            <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="serif" style={{ fontSize: 40 }}>{b.name}</span>
              <span className="muted" style={{ fontSize: 14 }}>{b.dates}{city ? ` · from ${city}` : ''}</span>
            </div>
            <span style={{ flex: '0 0 150px', fontSize: 13, color: 'var(--bronze)' }}>{b.seats}</span>
            <span style={{ flex: '0 0 200px', display: 'flex', flexDirection: 'column' }}>
              <span className="muted" style={{ fontSize: 12 }}>From</span>
              <span className="serif" style={{ fontSize: 34 }}>{fee}</span>
              <span className="muted" style={{ fontSize: 12 }}>{feeNote}</span>
            </span>
            <button type="button" className="pill" onClick={() => open('enquiry', { interest, city })}>Reserve your place</button>
          </div>
        ))}
      </div>
    </>
  );
}
