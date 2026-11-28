import Link from 'next/link';
import { requireAdmin } from '../../actions';
import { money, dateText } from '@/lib/account';

export default async function Cohorts() {
  const { db } = await requireAdmin('operations');
  const [{ data: cohorts }, { data: seats }] = await Promise.all([
    db.from('cohorts').select('*').order('start_date', { nullsFirst: false }),
    db.rpc('cohort_seats')
  ]);
  const taken = new Map<string, number>(((seats || []) as { cohort_id: string; taken: number }[]).map((x) => [x.cohort_id, Number(x.taken)]));
  return (
    <>
      <h1>Cohorts &amp; booking</h1>
      <p className="lead">Each cohort is one group departure: destination, departure country, dates, places, fee and payment schedule. Families can book open cohorts for their country.</p>
      <p><Link className="a-btn" href="/admin/cohorts/new">New cohort</Link></p>
      <table className="a-table" style={{ marginTop: 16 }}>
        <thead><tr><th>Cohort</th><th>Destination</th><th>Country</th><th>Dates</th><th>Places</th><th>Fee</th><th>Status</th></tr></thead>
        <tbody>
          {(cohorts || []).map((c) => (
            <tr key={c.id}>
              <td><Link href={`/admin/cohorts/${c.id}`}><b>{c.name}</b></Link></td>
              <td>{c.destination_slug}</td><td>{c.country}</td>
              <td>{c.start_date ? `${dateText(c.start_date)} – ${dateText(c.end_date)}` : '—'}</td>
              <td>{taken.get(c.id) || 0} / {c.capacity}</td>
              <td>{money(c.fee, c.currency)}</td>
              <td><span className={`a-pill${c.status === 'open' ? ' new' : ''}`}>{c.status}</span></td>
            </tr>
          ))}
          {!cohorts?.length && <tr><td colSpan={7}>No cohorts yet. Create one to open booking.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
