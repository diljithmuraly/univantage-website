/** Accepts a YouTube link or ID and returns the video ID. */
export function youtubeId(v: string) {
  const s = (v || '').trim();
  const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : /^[A-Za-z0-9_-]{11}$/.test(s) ? s : '';
}
