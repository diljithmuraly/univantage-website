import SubmitButton from '@/components/ui/SubmitButton';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '../../../actions';
import { saveBooking, savePayment, addPayment, reviewDocument, postUpdate } from '../../../ops-actions';
import { money, dateText, FORMS, FORM_KINDS } from '@/lib/account';

export default async function AdminBooking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireAdmin('operations');
  const { data: b } = await db
    .from('bookings')
    .select('*, students(*), cohorts(id, name, country, destination_slug, start_date), payments(*), documents(*), signatures(*)')
    .eq('id', id)
    .maybeSingle();
  if (!b) notFound();
  const { data: parent } = await db.from('profiles').select('full_name, phone, country').eq('id', b.parent_id).maybeSingle();
  const { data: school } = b.school_id ? await db.from('schools').select('name').eq('id', b.school_id).maybeSingle() : { data: null };
  const docs = (b.documents as { id: string; kind: string; path: string; status: string; file_name: string | null; review_note: string | null; uploaded_at: string }[]).sort((x, y) => y.uploaded_at.localeCompare(x.uploaded_at));
  const urls = new Map<string, string>();
  await Promise.all(docs.map(async (d) => { const { data } = await db.storage.from('documents').createSignedUrl(d.path, 900); if (data) urls.set(d.id, data.signedUrl); }));
  const payments = (b.payments as { id: string; label: string; amount: number; currency: string; due_date: string | null; status: string; method: string | null; gateway_ref: string | null; link_url: string | null; paid_at: string | null; sort: number }[]).sort((x, y) => x.sort - y.sort);
  const sigs = b.signatures as { form: string; signer_name: string; signed_at: string; answers: Record<string, string>; ip: string | null }[];

  return (
    <>
      <p><Link href="/admin/bookings" className="a-link">← All bookings</Link></p>
      <h1>{b.students?.full_name} · {b.ref}</h1>
      <p className="lead">
        {b.cohorts?.name} ({b.cohorts?.destination_slug}, {b.cohorts?.country}){b.cohorts?.start_date ? ` · departs ${dateText(b.cohorts.start_date)}` : ''}<br />
        Parent: {parent?.full_name} · {parent?.phone && <a href={`https://wa.me/${parent.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener">{parent.phone}</a>}
        {school && <> · School: {school.name}</>} · {b.students?.grade}{b.students?.date_of_birth ? ` · born ${dateText(b.students.date_of_birth)}` : ''}
      </p>

      <form action={saveBooking} className="a-filters" style={{ background: '#fff', border: '1px solid rgba(23,42,58,.1)', borderRadius: 14, padding: 14 }}>
        <input type="hidden" name="id" value={b.id} />
        <label>Booking <select name="status" defaultValue={b.status}>{['reserved', 'confirmed', 'cancelled', 'completed'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Visa <select name="visa_status" defaultValue={b.visa_status}>{['not_started', 'preparing', 'submitted', 'approved', 'refused', 'not_required'].map((x) => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}</select></label>
        <input name="admin_notes" defaultValue={b.admin_notes || ''} placeholder="Staff notes (not shown to family)" style={{ flex: 1, minWidth: 220 }} />
        <SubmitButton className="a-btn">Save</SubmitButton>
      </form>

      <h2 style={{ fontSize: 18, margin: '30px 0 12px' }}>Payments</h2>
      <table className="a-table">
        <thead><tr><th>Payment</th><th>Amount</th><th>Status</th><th>Record / payment link</th></tr></thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p.id}>
              <td><b>{p.label}</b><br /><span className="small muted">{p.due_date ? `Due ${dateText(p.due_date)}` : ''}</span></td>
              <td>{money(p.amount, p.currency)}</td>
              <td><span className={`a-pill${p.status === 'paid' ? ' new' : ''}`}>{p.status}</span>{p.paid_at && <><br /><span className="small muted">{dateText(p.paid_at)} · {p.method}</span></>}{p.gateway_ref && <><br /><span className="small muted">{p.gateway_ref}</span></>}</td>
              <td>
                <form action={savePayment} style={{ display: 'grid', gap: 6 }}>
                  <input type="hidden" name="id" value={p.id} /><input type="hidden" name="booking" value={b.id} />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <select name="status" defaultValue={p.status}>{['due', 'processing', 'paid', 'waived'].map((x) => <option key={x}>{x}</option>)}</select>
                    <select name="method" defaultValue={p.method || 'bank_transfer'}>{['bank_transfer', 'payment_link', 'razorpay', 'ccavenue', 'stripe', 'cash', 'other'].map((x) => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}</select>
                  </div>
                  <input name="gateway_ref" defaultValue={p.gateway_ref || ''} placeholder="Reference (bank or gateway)" />
                  <input name="link_url" defaultValue={p.link_url || ''} placeholder="Payment link for the family (optional)" />
                  <SubmitButton className="a-ghost" style={{ justifySelf: 'start', padding: '6px 14px' }}>Save</SubmitButton>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form action={addPayment} className="a-filters" style={{ marginTop: 10 }}>
        <input type="hidden" name="booking" value={b.id} /><input type="hidden" name="currency" value={b.currency} />
        <input name="label" placeholder="Extra payment, e.g. Visa fee" /><input name="amount" placeholder="Amount" inputMode="decimal" /><input type="date" name="due_date" />
        <SubmitButton className="a-ghost">Add payment</SubmitButton>
      </form>

      <h2 style={{ fontSize: 18, margin: '30px 0 12px' }}>Documents</h2>
      <table className="a-table">
        <tbody>
          {docs.map((d) => (
            <tr key={d.id}>
              <td><b>{d.kind}</b><br /><span className="small muted">{d.file_name} · {dateText(d.uploaded_at)}</span></td>
              <td>{urls.get(d.id) && <a href={urls.get(d.id)} target="_blank" rel="noopener">Open file</a>}</td>
              <td>
                <form action={reviewDocument} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <input type="hidden" name="id" value={d.id} /><input type="hidden" name="booking" value={b.id} />
                  <select name="status" defaultValue={d.status}><option value="uploaded">To check</option><option value="verified">Verified</option><option value="rejected">Ask to re-upload</option></select>
                  <input name="review_note" defaultValue={d.review_note || ''} placeholder="Note to family (if re-upload)" />
                  <SubmitButton className="a-ghost" style={{ padding: '6px 14px' }}>Save</SubmitButton>
                </form>
              </td>
            </tr>
          ))}
          {!docs.length && <tr><td>Nothing uploaded yet.</td></tr>}
        </tbody>
      </table>

      <h2 style={{ fontSize: 18, margin: '30px 0 12px' }}>Signed forms</h2>
      <div className="a-cards">
        {FORM_KINDS.map((f) => {
          const s = sigs.find((x) => x.form === f);
          return (
            <div key={f} className="a-card">
              <b>{FORMS[f].title}</b>
              {s ? (
                <>
                  <span>Signed by {s.signer_name}, {dateText(s.signed_at)}</span>
                  {FORMS[f].questions.map((q) => <span key={q.k}><b style={{ fontSize: 12 }}>{q.label}</b><br />{s.answers[q.k] || '—'}</span>)}
                  <a className="a-link" href={`/account/bookings/${b.id}/signed/${f}`} target="_blank" rel="noopener">Signed PDF</a>
                </>
              ) : <span>Not signed yet</span>}
            </div>
          );
        })}
      </div>

      <h2 style={{ fontSize: 18, margin: '30px 0 12px' }}>Message this family</h2>
      <form action={postUpdate} className="ed-top">
        <input type="hidden" name="scope" value="booking" /><input type="hidden" name="target" value={b.id} /><input type="hidden" name="back" value={`/admin/bookings/${b.id}`} />
        <label className="ed-field"><span>Subject</span><input name="title" required /></label>
        <label className="ed-field"><span>Message</span><textarea name="body" rows={3} required /></label>
        <div><SubmitButton className="a-ghost">Post to their account</SubmitButton></div>
      </form>
    </>
  );
}
