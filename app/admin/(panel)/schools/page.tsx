import SubmitButton from '@/components/ui/SubmitButton';
import { requireAdmin } from '../../actions';
import { setSchoolStatus } from '../../ops-actions';
import { dateText } from '@/lib/account';

export default async function Schools() {
  const { db } = await requireAdmin('operations');
  const { data: schools } = await db.from('schools').select('*, school_members(user_id, job_title), bookings(id)').order('created_at', { ascending: false });
  const ids = (schools || []).flatMap((s) => (s.school_members as { user_id: string }[]).map((m) => m.user_id));
  const { data: people } = ids.length ? await db.from('profiles').select('id, full_name, phone').in('id', ids) : { data: [] };
  const who = new Map((people || []).map((p) => [p.id, p]));

  return (
    <>
      <h1>Schools</h1>
      <p className="lead">Schools that registered online. Approve a school to give it its code, invite link and student tracker.</p>
      <table className="a-table">
        <thead><tr><th>School</th><th>Coordinator</th><th>Code</th><th>Students</th><th>Status</th><th /></tr></thead>
        <tbody>
          {(schools || []).map((s) => (
            <tr key={s.id}>
              <td><b>{s.name}</b><br /><span className="small muted">{[s.city, s.country, s.curriculum, s.estimate && `est. ${s.estimate}`, s.partner_id && `partner ${s.partner_id}`].filter(Boolean).join(' · ')}<br />Registered {dateText(s.created_at)}</span></td>
              <td>{(s.school_members as { user_id: string; job_title: string | null }[]).map((m) => {
                const p = who.get(m.user_id);
                return <div key={m.user_id}>{p?.full_name}{m.job_title ? `, ${m.job_title}` : ''}<br />{p?.phone && <a href={`https://wa.me/${p.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener">{p.phone}</a>}</div>;
              })}</td>
              <td><code>{s.join_code}</code></td>
              <td>{(s.bookings as unknown[]).length}</td>
              <td><span className={`a-pill${s.status === 'approved' ? ' new' : ''}`}>{s.status}</span></td>
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  {s.status !== 'approved' && <form action={setSchoolStatus}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="status" value="approved" /><SubmitButton className="a-btn" style={{ padding: '7px 14px' }}>Approve</SubmitButton></form>}
                  {s.status !== 'rejected' && <form action={setSchoolStatus}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="status" value="rejected" /><SubmitButton className="a-ghost" style={{ padding: '6px 12px' }}>{s.status === 'approved' ? 'Suspend' : 'Decline'}</SubmitButton></form>}
                </div>
              </td>
            </tr>
          ))}
          {!schools?.length && <tr><td colSpan={6}>No schools yet.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
