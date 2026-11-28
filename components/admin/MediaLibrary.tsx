'use client';
import { useCallback, useEffect, useState } from 'react';
import { browserClient, uploadMedia } from '@/lib/supabase-browser';

type Item = { name: string; path: string; url: string; size: number; created: string };

export default function MediaLibrary() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const db = browserClient();
    const { data: folders } = await db.storage.from('media').list('uploads', { limit: 100, sortBy: { column: 'name', order: 'desc' } });
    const all: Item[] = [];
    for (const f of folders || []) {
      const { data: files } = await db.storage.from('media').list(`uploads/${f.name}`, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
      for (const x of files || []) {
        const path = `uploads/${f.name}/${x.name}`;
        all.push({ name: x.name.replace(/^[a-z0-9]+-/, ''), path, url: db.storage.from('media').getPublicUrl(path).data.publicUrl, size: x.metadata?.size || 0, created: x.created_at || '' });
      }
    }
    setItems(all);
  }, []);

  useEffect(() => { load(); }, [load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setMsg('');
    try { for (const f of Array.from(files)) await uploadMedia(f); await load(); setMsg('Uploaded.'); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };

  const remove = async (path: string) => {
    if (!confirm('Delete this file? Any page still using it will show a broken image.')) return;
    const { error } = await browserClient().storage.from('media').remove([path]);
    if (error) setMsg(error.message); else load();
  };

  return (
    <>
      <div className="a-filters">
        <label className="a-btn" style={{ cursor: 'pointer' }}>{busy ? 'Uploading…' : 'Upload files'}<input type="file" multiple hidden accept="image/*,video/mp4,video/webm" onChange={(e) => upload(e.target.files)} /></label>
        {msg && <span className="small">{msg}</span>}
      </div>
      <div className="a-cards">
        {items.map((it) => (
          <div key={it.path} className="a-card" style={{ padding: 12 }}>
            {/\.(mp4|webm)$/.test(it.path) ? <video src={it.url} muted style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }} /> : <img src={it.url} alt="" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, background: '#eee' }} />}
            <span style={{ wordBreak: 'break-all' }}>{it.name}</span>
            <span>{(it.size / 1024 / 1024).toFixed(1)} MB</span>
            <span style={{ display: 'flex', gap: 12 }}>
              <button type="button" className="a-link" onClick={() => navigator.clipboard.writeText(it.url).then(() => setMsg('Link copied'))}>Copy link</button>
              <button type="button" className="a-link" style={{ color: '#8a2c2c' }} onClick={() => remove(it.path)}>Delete</button>
            </span>
          </div>
        ))}
        {!items.length && <p className="muted">No uploads yet.</p>}
      </div>
    </>
  );
}
