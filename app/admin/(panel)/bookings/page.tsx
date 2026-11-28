import SubmitButton from '@/components/ui/SubmitButton';
import Link from 'next/link';
import { requireAdmin } from '../../actions';
import { money, dateText } from '@/lib/account';

type Row = {
  id: string; ref: string; status: string; visa_status: string; currency: string; total: number; created_at: string;
  students: { full_name: string; grade: string | null } | null;
  cohorts: { name: string; country: string; destination_slug: string } | null;
  payments: { amount: number; status: string }[]; documents: { kind: string; status: string }[]; signatures: { form: string }[];
};

export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { db } = await requireAdmin('operations');
  let q = db.from('bookings').select('id, ref, status, visa_status, currency, total, created_at, students(full_name, grade), cohorts!inner(name, country, destination_slug), payments(amount, status), documents(kind, status), signatures(form)').order('created_at', { ascending: false }).limit(500);
  if (sp.status) q = q.eq('status', sp.status);
  if (sp.country) q = q.eq('cohorts.country', sp.country);
  if (sp.q) q = q.ilike('ref', `%${sp.q.replace(/[%,]/g, '')}%`);
  const { data, error } = await q;
  const rows = (data || []) as unknown as Row[];
  const needsReview = (r: Row) => r.documents.some((d) => d.status === 'uploaded');

  return (
    <>
      <h1>Bookings</h1>
      <p className="lead">Every reserved place: payments, documents, signed forms and visa progress. Open one to verify documents or record a payment.</p>
      <form className="a-filters">
        <input name="q" placeholder="Booking reference" defaultValue={sp.q} />
        <select name="status" defaultValue={sp.status || ''}><option value="">Any status</option>{['reserved', 'confirmed', 'cancelled', 'completed'].map((x) => <option key={x}>{x}</option>)}</select>
        <select name="country" defaultValue={sp.country || ''}><option value="">All countries</option>{['IN', 'AE', 'NP', 'LK', 'BT', 'INTL'].map((x) => <option key={x}>{x}</option>)}</select>
        <SubmitButton className="a-ghost">Filter</SubmitButton>
      </form>
      {error && <p className="a-note">{error.message}</p>}
      <table className="a-table">
        <thead><tr><th>Booking</th><th>Student</th><th>Cohort</th><th>Paid</th><th>Docs</th><th>Forms</th><th>Visa</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const paid = r.payments.filter((p) => p.status === 'paid' || p.status === 'waived').reduce((a, p) => a + Number(p.amount), 0);
            const docs = new Set(r.documents.filter((d) => d.status !== 'rejected').map((d) => d.kind)).size;
            return (
              <tr key={r.id}>
                <td><Link href={`/admin/bookings/${r.id}`}><b>{r.ref}</b></Link><br /><span className="small muted">{dateText(r.created_at)}</span></td>
                <td>{r.students?.full_name}<br /><span className="small muted">{r.students?.grade}</span></td>
                <td>{r.cohorts?.name}<br /><span className="small muted">{r.cohorts?.destination_slug} · {r.cohorts?.country}</span></td>
                <td>{money(paid, r.currency)}<br /><span className="small muted">of {money(r.total, r.currency)}</span></td>
                <td>{docs}/3 {needsReview(r) && <span className="a-pill new">to check</span>}</td>
                <td>{r.signatures.length}/3</td>
                <td>{r.visa_status.replace('_', ' ')}</td>
                <td><span className={`a-pill${r.status === 'confirmed' ? ' new' : ''}`}>{r.status}</span></td>
              </tr>
            );
          })}
          {!rows.length && <tr><td colSpan={8}>No bookings yet.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
