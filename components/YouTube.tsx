'use client';
import { useState } from 'react';
import { youtubeId } from '@/lib/youtube';

/** Shows the video thumbnail and only loads YouTube when someone presses play (faster, more private). */
export default function YouTube({ url, title }: { url: string; title: string }) {
  const id = youtubeId(url);
  const [play, setPlay] = useState(false);
  if (!id) return null;
  return (
    <div style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: 22, overflow: 'hidden', background: 'var(--ink)' }}>
      {play ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
      ) : (
        <button type="button" onClick={() => setPlay(true)} aria-label={`Play ${title}`} style={{ position: 'absolute', inset: 0, border: 0, padding: 0, cursor: 'pointer', background: 'none' }}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
          <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(23,42,58,.7), transparent 60%)' }} />
          <span style={{ position: 'absolute', left: 24, bottom: 20, right: 24, color: 'var(--paper)', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, fontSize: 17 }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', border: '1px solid var(--gold)', display: 'grid', placeItems: 'center', flexShrink: 0 }} aria-hidden="true">▶</span>{title}
          </span>
        </button>
      )}
    </div>
  );
}
