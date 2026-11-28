'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase-browser';

type Doc = { id: string; status: string; file_name: string | null; review_note: string | null; url: string | null };

export function DocUploader({ bookingId, kind, label, help, docs, canEdit }: { bookingId: string; kind: string; label: string; help: string; docs: Doc[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const current = docs[0];

  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setErr('Please keep files under 10 MB.');
    if (!/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(file.type)) return setErr('Please upload a photo (JPG, PNG) or a PDF.');
    setBusy(true); setErr('');
    const db = browserClient();
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${bookingId}/${kind}-${Date.now().toString(36)}.${ext}`;
    const up = await db.storage.from('documents').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { setErr(up.error.message); setBusy(false); return; }
    const ins = await db.from('documents').insert({ booking_id: bookingId, kind, path, file_name: file.name.slice(0, 120) });
    if (ins.error) setErr(ins.error.message);
    setBusy(false);
    router.refresh();
  };

  const remove = async () => {
    if (!current || !confirm('Remove this file?')) return;
    const db = browserClient();
    await db.from('documents').delete().eq('id', current.id);
    router.refresh();
  };

  const status = !current ? <span className="muted small">Upload needed</span>
    : current.status === 'verified' ? <span className="ok">Verified</span>
    : current.status === 'rejected' ? <span className="bad">Please upload again{current.review_note ? `: ${current.review_note}` : ''}</span>
    : <span className="warn">Received · being checked</span>;

  return (
    <div className="acc-row">
      <span className="t"><b>{label}</b><span>{help}</span>{status}{err && <span className="bad">{err}</span>}</span>
      <span style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        {current?.url && <a className="textlink" href={current.url} target="_blank" rel="noopener">View</a>}
        {canEdit && current && current.status !== 'verified' && <button type="button" className="textlink" onClick={remove}>Remove</button>}
        {canEdit && (!current || current.status === 'rejected') && (
          <label className="ghost" style={{ cursor: 'pointer' }}>
            {busy ? 'Uploading…' : 'Upload'}
            <input type="file" hidden accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" capture={undefined} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        )}
      </span>
    </div>
  );
}

type PayInfo =
  | { gateway: 'razorpay'; key: string; order_id: string; amount: number; currency: string; name: string; description: string; prefill: Record<string, string> }
  | { gateway: 'redirect'; url: string }
  | { gateway: 'manual'; bank: string; link: string | null; reference: string; amount: string };

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void } } }

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(s);
  });
}

export function PayButton({ paymentId, bookingUrl }: { paymentId: string; bookingUrl: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [manual, setManual] = useState<Extract<PayInfo, { gateway: 'manual' }> | null>(null);

  const pay = async () => {
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/pay/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId }) });
      const info = (await res.json()) as PayInfo & { error?: string };
      if (!res.ok) throw new Error(info.error || 'Payment could not start');
      if (info.gateway === 'redirect') { window.location.href = info.url; return; }
      if (info.gateway === 'manual') { setManual(info); setBusy(false); return; }
      await loadRazorpay();
      const rz = new window.Razorpay!({
        key: info.key, order_id: info.order_id, amount: info.amount, currency: info.currency, name: info.name, description: info.description, prefill: info.prefill,
        theme: { color: '#172A3A' },
        handler: async (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          const v = await fetch('/api/pay/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...r, paymentId }) });
          if (!v.ok) setErr('We could not confirm the payment yet. If money was taken, it will show here shortly.');
          router.replace(`${bookingUrl}?paid=1`); router.refresh();
        },
        modal: { ondismiss: () => setBusy(false) }
      });
      rz.open();
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <>
      <button type="button" className="pill small" onClick={pay} disabled={busy}>{busy ? 'Opening…' : 'Pay now'}</button>
      {err && <span className="bad" style={{ flexBasis: '100%' }}>{err}</span>}
      {manual && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setManual(null)}>
          <div className="dialog" role="dialog" aria-modal="true" aria-label="How to pay">
            <button type="button" className="x" aria-label="Close" onClick={() => setManual(null)}>×</button>
            <p className="eyebrow">HOW TO PAY</p>
            <h2 className="serif" style={{ fontSize: 44, marginBottom: 20 }}>{manual.amount}</h2>
            {manual.link && <p style={{ marginTop: 0 }}><a className="pill" href={manual.link} target="_blank" rel="noopener">Pay with the secure link</a></p>}
            <p className="muted small" style={{ marginBottom: 8 }}>{manual.link ? 'Or pay by bank transfer:' : 'Pay by bank transfer:'}</p>
            <div className="letter" style={{ whiteSpace: 'pre-wrap' }}>{manual.bank}</div>
            <p style={{ fontSize: 14 }}>Please use <b>{manual.reference}</b> as the reference. We mark the payment as received once it reaches us, usually within two working days.</p>
          </div>
        </div>
      )}
    </>
  );
}
