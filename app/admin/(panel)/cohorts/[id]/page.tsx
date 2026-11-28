import SubmitButton from '@/components/ui/SubmitButton';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '../../../actions';
import { saveCohort, postUpdate } from '../../../ops-actions';
import { ALL_CODES } from '@/lib/country';

const CURRENCY: Record<string, string> = { IN: 'INR', AE: 'AED', NP: 'USD', LK: 'USD', BT: 'USD', INTL: 'USD' };

export default async function EditCohort({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { db } = await requireAdmin('operations');
  const { data: dests } = await db.from('destinations').select('slug, data').order('sort');
  const isNew = id === 'new';
  const { data: c } = isNew ? { data: null } : await db.from('cohorts').select('*').eq('id', id).maybeSingle();
  if (!isNew && !c) notFound();
  const { data: bookings } = isNew ? { data: [] } : await db.from('bookings').select('id, ref, status, students(full_name)').eq('cohort_id', id).order('created_at');
  const schedule: { label: string; amount: number; due?: string | null }[] = c?.schedule?.length ? c.schedule : [{ label: 'Deposit', amount: 0 }, { label: 'Instalment I', amount: 0 }, { label: 'Final payment', amount: 0 }];
  const rows = [...schedule, ...Array.from({ length: Math.max(0, 6 - schedule.length) }, () => ({ label: '', amount: 0, due: '' }))];

  return (
    <>
      <p><Link href="/admin/cohorts" className="a-link">← All cohorts</Link></p>
      <h1>{isNew ? 'New cohort' : c.name}</h1>
      {sp.saved && <p className="a-note">Saved.</p>}
      <form action={saveCohort} className="ed-top">
        {!isNew && <input type="hidden" name="id" value={c.id} />}
        <div className="ed-card" style={{ padding: 18, display: 'grid', gap: 14, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <label className="ed-field"><span>Destination</span><select name="destination_slug" defaultValue={c?.destination_slug} className="a-sel">{(dests || []).map((d) => <option key={d.slug} value={d.slug}>{(d.data as { name: string }).name}</option>)}</select></label>
          <label className="ed-field"><span>Families from</span><select name="country" defaultValue={c?.country || 'AE'}>{ALL_CODES.map((x) => <option key={x} value={x}>{x === 'INTL' ? 'International (all other countries)' : x}</option>)}</select></label>
          <label className="ed-field"><span>Name</span><input name="name" required defaultValue={c?.name || ''} placeholder="e.g. UAE · Cohort I" /></label>
          <label className="ed-field"><span>Status</span><select name="status" defaultValue={c?.status || 'draft'}><option value="draft">Draft (hidden)</option><option value="open">Open for booking</option><option value="closed">Closed</option></select></label>
          <label className="ed-field"><span>Start date</span><input type="date" name="start_date" defaultValue={c?.start_date || ''} /></label>
          <label className="ed-field"><span>End date</span><input type="date" name="end_date" defaultValue={c?.end_date || ''} /></label>
          <label className="ed-field"><span>Places</span><input type="number" name="capacity" min={1} defaultValue={c?.capacity || 30} /></label>
          <label className="ed-field"><span>Currency</span><select name="currency" defaultValue={c?.currency || 'AED'}>{['INR', 'AED', 'USD'].map((x) => <option key={x}>{x}</option>)}</select><span className="ed-help">Usual: {Object.entries(CURRENCY).map(([k, v]) => `${k} ${v}`).join(' · ')}</span></label>
          <label className="ed-field"><span>Total fee</span><input name="fee" inputMode="decimal" defaultValue={c?.fee || ''} /><span className="ed-help">Leave empty to add up the schedule below.</span></label>
        </div>
        <div className="ed-card" style={{ padding: 18 }}>
          <b>Payment schedule</b>
          <p className="ed-help">Families see these as separate payments in their account. Leave a row empty to skip it.</p>
          {rows.map((r, i) => (
            <div key={i} className="ed-row">
              <input name={`label_${i}`} defaultValue={r.label} placeholder="Label, e.g. Deposit" />
              <input name={`amount_${i}`} defaultValue={r.amount || ''} placeholder="Amount" inputMode="decimal" />
              <input type="date" name={`due_${i}`} defaultValue={r.due || ''} />
            </div>
          ))}
        </div>
        <div><SubmitButton className="a-btn">Save cohort</SubmitButton></div>
      </form>

      {!isNew && (
        <>
          <h2 style={{ fontSize: 18, margin: '36px 0 12px' }}>Families booked ({bookings?.length || 0})</h2>
          <table className="a-table"><tbody>
            {(bookings || []).map((b) => <tr key={b.id}><td><Link href={`/admin/bookings/${b.id}`}>{b.ref}</Link></td><td>{(b.students as unknown as { full_name: string })?.full_name}</td><td>{b.status}</td></tr>)}
            {!bookings?.length && <tr><td>No bookings yet.</td></tr>}
          </tbody></table>
          <h2 style={{ fontSize: 18, margin: '36px 0 12px' }}>Message every family in this cohort</h2>
          <form action={postUpdate} className="ed-top">
            <input type="hidden" name="scope" value="cohort" /><input type="hidden" name="target" value={c.id} /><input type="hidden" name="back" value={`/admin/cohorts/${c.id}`} />
            <label className="ed-field"><span>From</span><input name="author" defaultValue="Univantage travel manager" /></label>
            <label className="ed-field"><span>Subject</span><input name="title" required /></label>
            <label className="ed-field"><span>Message</span><textarea name="body" rows={4} required /></label>
            <div><SubmitButton className="a-ghost">Post update</SubmitButton></div>
          </form>
        </>
      )}
    </>
  );
}
