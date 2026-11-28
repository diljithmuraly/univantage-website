'use client';
import { useEffect, useRef, useState } from 'react';
import type { Field } from '@/lib/schemas';
import { uploadMedia } from '@/lib/supabase-browser';

type Json = Record<string, unknown>;
type SaveResult = { ok: boolean; error?: string };
const CODES = ['IN', 'AE', 'NP', 'LK', 'BT', 'INTL'];

export default function Editor({ fields, initial, save, previewHref }: { fields: Field[]; initial: Json; save: (data: Json) => Promise<SaveResult>; previewHref?: string }) {
  const [data, setData] = useState<Json>(initial);
  const [state, setState] = useState<'clean' | 'dirty' | 'saving' | 'saved' | 'error'>('clean');
  const [error, setError] = useState('');
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setState('dirty');
  }, [data]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (state === 'dirty') e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state]);

  const onSave = async () => {
    setState('saving');
    const res = await save(data);
    if (res.ok) setState('saved');
    else { setError(res.error || 'Could not save'); setState('error'); }
  };

  return (
    <div>
      <div className="ed-bar">
        <span className={`ed-state ${state}`}>
          {{ clean: 'No changes', dirty: 'Unsaved changes', saving: 'Saving…', saved: 'Saved and live on the website', error: error }[state]}
        </span>
        <span style={{ display: 'flex', gap: 10 }}>
          {previewHref && <a className="a-ghost" href={previewHref} target="_blank" rel="noopener">View page</a>}
          <button type="button" className="a-btn" onClick={onSave} disabled={state === 'saving' || state === 'clean'}>Save changes</button>
        </span>
      </div>
      <Fields fields={fields} value={data} onChange={setData} top />
    </div>
  );
}

function Fields({ fields, value, onChange, top }: { fields: Field[]; value: Json; onChange: (v: Json) => void; top?: boolean }) {
  return (
    <div className={top ? 'ed-top' : 'ed-fields'}>
      {fields.map((f) => (
        <FieldInput key={f.k} field={f} value={value?.[f.k]} onChange={(v) => onChange({ ...value, [f.k]: v })} top={top} />
      ))}
    </div>
  );
}

function FieldInput({ field, value, onChange, top }: { field: Field; value: unknown; onChange: (v: unknown) => void; top?: boolean }) {
  const help = field.help ? <span className="ed-help">{field.help}</span> : null;
  switch (field.type) {
    case 'text':
      return <label className="ed-field"><span>{field.label}</span><input value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case 'number':
      return <label className="ed-field"><span>{field.label}</span><input type="number" value={(value as number) ?? 0} onChange={(e) => onChange(Number(e.target.value))} />{help}</label>;
    case 'textarea':
    case 'rich':
      return (
        <label className="ed-field"><span>{field.label}</span>
          <textarea rows={field.type === 'rich' ? 3 : 3} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
          {help}
        </label>
      );
    case 'image':
    case 'video':
      return <MediaInput label={field.label} help={field.help} value={(value as string) ?? ''} onChange={onChange} kind={field.type} />;
    case 'strings': {
      const arr = (value as string[]) || [];
      return (
        <div className="ed-field"><span>{field.label}</span>{help}
          {arr.map((s, i) => (
            <div key={i} className="ed-row">
              <input value={s} onChange={(e) => onChange(arr.map((x, j) => (j === i ? e.target.value : x)))} />
              <Mover i={i} arr={arr} onChange={onChange} />
            </div>
          ))}
          <button type="button" className="a-link" onClick={() => onChange([...arr, ''])}>+ Add</button>
        </div>
      );
    }
    case 'images': {
      const arr = (value as string[]) || [];
      return (
        <div className="ed-field"><span>{field.label}</span>{help}
          <div className="ed-thumbs">
            {arr.map((src, i) => (
              <div key={i} className="ed-thumb"><img src={src} alt="" /><button type="button" className="a-link" onClick={() => onChange(arr.filter((_, j) => j !== i))}>Remove</button></div>
            ))}
          </div>
          <MediaInput label="Add a logo" value="" onChange={(v) => v && onChange([...arr, v as string])} kind="image" compact />
        </div>
      );
    }
    case 'group':
      return top ? (
        <details className="ed-card" open={false}>
          <summary>{field.label}</summary>
          {help}
          <Fields fields={field.fields} value={(value as Json) || {}} onChange={onChange} />
        </details>
      ) : (
        <fieldset className="ed-group"><legend>{field.label}</legend>{help}<Fields fields={field.fields} value={(value as Json) || {}} onChange={onChange} /></fieldset>
      );
    case 'list': {
      const arr = (value as Json[]) || [];
      const body = (
        <>
          {help}
          {arr.map((item, i) => (
            <details key={i} className="ed-item">
              <summary>
                <span>{String((field.itemTitle && item[field.itemTitle]) || `Item ${i + 1}`)}</span>
                <Mover i={i} arr={arr} onChange={onChange} />
              </summary>
              <Fields fields={field.item} value={item} onChange={(v) => onChange(arr.map((x, j) => (j === i ? v : x)))} />
            </details>
          ))}
          <button type="button" className="a-link" onClick={() => onChange([...arr, Object.fromEntries(field.item.map((f) => [f.k, f.type === 'number' ? 0 : '']))])}>+ Add</button>
        </>
      );
      return top ? <details className="ed-card"><summary>{field.label} <small>({arr.length})</small></summary>{body}</details> : <fieldset className="ed-group"><legend>{field.label}</legend>{body}</fieldset>;
    }
    case 'fees': {
      const map = (value as Record<string, { fee?: string; note?: string }>) || {};
      return (
        <details className="ed-card"><summary>{field.label}</summary>{help}
          <div className="ed-fees">
            {CODES.map((c) => (
              <div key={c} className="ed-row">
                <b style={{ width: 50 }}>{c}</b>
                <input placeholder="Fee, e.g. AED 18,500" value={map[c]?.fee || ''} onChange={(e) => onChange({ ...map, [c]: { ...map[c], fee: e.target.value } })} />
                <input placeholder="Note (optional)" value={map[c]?.note || ''} onChange={(e) => onChange({ ...map, [c]: { ...map[c], note: e.target.value } })} />
              </div>
            ))}
          </div>
        </details>
      );
    }
  }
}

function Mover({ i, arr, onChange }: { i: number; arr: unknown[]; onChange: (v: unknown) => void }) {
  const move = (to: number) => { const a = [...arr]; const [x] = a.splice(i, 1); a.splice(to, 0, x); onChange(a); };
  return (
    <span className="ed-move" onClick={(e) => e.preventDefault()}>
      <button type="button" title="Move up" disabled={i === 0} onClick={() => move(i - 1)}>↑</button>
      <button type="button" title="Move down" disabled={i === arr.length - 1} onClick={() => move(i + 1)}>↓</button>
      <button type="button" title="Remove" onClick={() => confirm('Remove this item?') && onChange(arr.filter((_, j) => j !== i))}>✕</button>
    </span>
  );
}

function MediaInput({ label, help, value, onChange, kind, compact }: { label: string; help?: string; value: string; onChange: (v: unknown) => void; kind: 'image' | 'video'; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (file?: File) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { setErr('That file is over 50 MB. Please compress it first.'); return; }
    setBusy(true); setErr('');
    try { onChange(await uploadMedia(file)); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="ed-field"><span>{label}</span>
      <div className="ed-media">
        {!compact && value && (kind === 'image' ? <img src={value} alt="" /> : <video src={value} muted playsInline />)}
        <div style={{ flex: 1, display: 'grid', gap: 6 }}>
          {!compact && <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Upload a file or paste a link" />}
          <label className="a-ghost" style={{ justifySelf: 'start', cursor: 'pointer' }}>
            {busy ? 'Uploading…' : value && !compact ? 'Replace' : 'Upload'}
            <input type="file" accept={kind === 'image' ? 'image/*' : 'video/mp4,video/webm'} hidden onChange={(e) => pick(e.target.files?.[0])} />
          </label>
        </div>
      </div>
      {help && <span className="ed-help">{help}</span>}
      {err && <span className="ed-err">{err}</span>}
    </div>
  );
}
