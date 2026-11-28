import SubmitButton from '@/components/ui/SubmitButton';
import { requireAdmin, addStaff, setStaffRole, removeStaff } from '../../actions';
import { ROLE_LABELS, type StaffRole } from '@/lib/roles';

const ROLES = Object.keys(ROLE_LABELS) as StaffRole[];

export default async function Staff({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { db, user } = await requireAdmin('staff');
  const [{ data: staff, error }, { data: log }] = await Promise.all([
    db.from('admins').select('*').order('email'),
    db.from('notifications').select('created_at, channel, recipient, kind, subject, status, error').order('created_at', { ascending: false }).limit(40)
  ]);

  return (
    <>
      <h1>Staff &amp; access</h1>
      <p className="lead">Who can use this editor, and what each person can change.</p>
      {sp.added === 'invited' && <p className="a-ok">Added. An invite email is on its way so they can set a password.</p>}
      {sp.added === 'existing' && <p className="a-ok">Added. They can sign in at /admin/login (or use “Forgot password” if they have no password yet).</p>}
      {sp.saved && <p className="a-ok">Role updated.</p>}
      {sp.removed && <p className="a-ok">Removed. They can no longer use the editor.</p>}
      {(sp.error || error) && <p className="a-note">{sp.error || error?.message}</p>}

      <form action={addStaff} className="a-filters" style={{ marginBottom: 26 }}>
        <input name="email" type="email" required placeholder="name@univantage.ae" style={{ minWidth: 260 }} />
        <select name="role" defaultValue="editor">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
        <SubmitButton>Add staff member</SubmitButton>
      </form>

      <table className="a-table">
        <thead><tr><th>Email</th><th>Role</th><th /></tr></thead>
        <tbody>
          {(staff || []).map((s: { email: string; role?: string }) => (
            <tr key={s.email}>
              <td>{s.email}{s.email.toLowerCase() === user.email?.toLowerCase() && <span className="small muted"> (you)</span>}</td>
              <td>
                <form action={setStaffRole} style={{ display: 'flex', gap: 8 }}>
                  <input type="hidden" name="email" value={s.email} />
                  <select name="role" defaultValue={s.role || 'owner'}>{ROLES.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}</select>
                  <SubmitButton className="a-ghost">Save</SubmitButton>
                </form>
              </td>
              <td>
                {s.email.toLowerCase() !== user.email?.toLowerCase() && (
                  <form action={removeStaff}><input type="hidden" name="email" value={s.email} /><SubmitButton className="a-ghost">Remove</SubmitButton></form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="a-help" style={{ marginTop: 18 }}>
        {ROLES.map((r) => <div key={r}><b>{r[0].toUpperCase() + r.slice(1)}</b> — {ROLE_LABELS[r].split('— ')[1]}</div>)}
      </div>

      <h2 style={{ fontSize: 18, margin: '40px 0 12px' }}>Recent emails &amp; WhatsApp messages</h2>
      {!log?.length ? <p className="muted">Nothing sent yet. Messages appear here once email (Resend) or WhatsApp keys are added.</p> : (
        <table className="a-table">
          <thead><tr><th>When</th><th>Channel</th><th>To</th><th>What</th><th>Status</th></tr></thead>
          <tbody>
            {log.map((n, i) => (
              <tr key={i}>
                <td>{new Date(n.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                <td>{n.channel}</td><td>{n.recipient}</td><td>{n.subject || n.kind}</td>
                <td title={n.error || ''}>{n.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
