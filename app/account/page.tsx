import Link from 'next/link';
import { redirect } from 'next/navigation';
import AccountShell from '@/components/AccountShell';
import ActionForm from '@/components/account/ActionForm';
import { requireAccount, money, dateText } from '@/lib/account';
import { getContent } from '@/lib/content';
import { addChild } from './actions';

type BookingRow = {
  id: string; ref: string; status: string; currency: string; total: number;
  cohorts: { name: string; destination_slug: string; start_date: string | null } | null;
  payments: { amount: number; status: string; due_date: string | null }[];
  documents: { kind: string; status: string }[];
  signatures: { form: string }[];
};
type StudentRow = { id: string; full_name: string; grade: string | null; school_name: string | null; school_id: string | null; bookings: BookingRow[] };

export default async function Account() {
  const { db, profile, user } = await requireAccount();
  if (profile.role === 'school') redirect('/account/school');
  const { site, destinations } = await getContent();

  const { data } = await db
    .from('students')
    .select('id, full_name, grade, school_name, school_id, bookings(id, ref, status, currency, total, cohorts(name, destination_slug, start_date), payments(amount, status, due_date), documents(kind, status), signatures(form))')
    .order('created_at');
  const students = (data || []) as unknown as StudentRow[];
  const { data: updates } = await db.from('updates').select('id, created_at, title, body, author_name').order('created_at', { ascending: false }).limit(4);
  const parent = profile.role === 'parent';
  const first = profile.full_name.split(' ')[0];

  return (
    <AccountShell>
      <p className="eyebrow">{parent ? 'FAMILY ACCOUNT' : 'STUDENT ACCOUNT'}</p>
      <h1 className="serif acc-title">{first ? `Hello, ${first}.` : 'Hello.'}</h1>
      <p className="acc-lead">{site.accounts.welcome}</p>

      {students.length === 0 && !parent && (
        <p className="note">Your trip will appear here once your parent adds your email to your profile in their account.</p>
      )}

      {students.map((s) => (
        <section key={s.id} className="acc-section" style={{ marginTop: 40 }}>
          <div className="row">
            <h2 className="serif h4">{s.full_name}</h2>
            <span className="muted small">{[s.grade, s.school_name].filter(Boolean).join(' · ')}</span>
          </div>
          {s.bookings.filter((b) => b.status !== 'cancelled').length === 0 ? (
            <div className="acc-card">
              <span className="muted">No program booked yet.</span>
              {parent && <Link href={`/account/book?student=${s.id}`} className="pill" style={{ alignSelf: 'flex-start' }}>Book a program</Link>}
            </div>
          ) : (
            <div className="acc-grid">
              {s.bookings.filter((b) => b.status !== 'cancelled').map((b) => {
                const d = destinations.find((x) => x.slug === b.cohorts?.destination_slug);
                const paid = b.payments.filter((p) => p.status === 'paid' || p.status === 'waived').reduce((a, p) => a + Number(p.amount), 0);
                const docs = new Set(b.documents.filter((x) => x.status !== 'rejected').map((x) => x.kind)).size;
                const todo = (3 - Math.min(docs, 3)) + (3 - b.signatures.length) + b.payments.filter((p) => p.status === 'due').length;
                return (
                  <Link key={b.id} href={`/account/bookings/${b.id}`} className="card" style={{ height: 300 }}>
                    {d && <img src={d.data.cardImage} alt="" />}
                    <span className="dest-shade" />
                    <span className="card-copy" style={{ gap: 4 }}>
                      <span className="small" style={{ letterSpacing: '.15em' }}>{b.ref}</span>
                      <span className="serif" style={{ fontSize: 40 }}>{d?.data.name || b.cohorts?.destination_slug}</span>
                      <span className="small">{b.cohorts?.name}{b.cohorts?.start_date ? ` · ${dateText(b.cohorts.start_date)}` : ''}</span>
                      <span className="small">{money(paid, b.currency)} of {money(b.total, b.currency)} paid · {todo > 0 ? `${todo} to do` : 'All done'}</span>
                    </span>
                  </Link>
                );
              })}
              {parent && <Link href={`/account/book?student=${s.id}`} className="acc-card" style={{ justifyContent: 'center', alignItems: 'center', minHeight: 300 }}><span className="serif" style={{ fontSize: 32 }}>+ Another program</span></Link>}
            </div>
          )}
        </section>
      ))}

      {parent && (
        <section className="acc-section">
          <div className="split">
            <div>
              <p className="eyebrow">ADD A CHILD</p>
              <h2 className="serif h4" style={{ marginBottom: 16 }}>Who is<br /><em>travelling?</em></h2>
              <p className="muted" style={{ margin: 0 }}>If their school gave you a code, add it so the school can follow the group. Add your child’s own email if they would like a student login.</p>
            </div>
            <ActionForm action={addChild} submit="Add child" className="form fields" resetOnOk>
              <label className="field full">Full name (as in passport)<input name="full_name" required /></label>
              <label className="field">Grade<select name="grade"><option>Grade 9</option><option>Grade 10</option><option>Grade 11</option><option>Grade 12</option></select></label>
              <label className="field">Date of birth<input name="date_of_birth" type="date" /></label>
              <label className="field">School<input name="school_name" /></label>
              <label className="field">School code (optional)<input name="school_code" style={{ textTransform: 'uppercase' }} defaultValue={(user.user_metadata?.school_code as string) || ''} /></label>
              <label className="field full">Child’s email for a student login (optional)<input name="student_email" type="email" /></label>
            </ActionForm>
          </div>
        </section>
      )}

      {!!updates?.length && (
        <section className="acc-section">
          <p className="eyebrow">LATEST UPDATES</p>
          {updates.map((u) => (
            <div key={u.id} className="acc-row"><span className="t"><b>{u.title}</b><span>{u.body}</span></span><span className="muted small">{u.author_name ? `${u.author_name} · ` : ''}{dateText(u.created_at)}</span></div>
          ))}
        </section>
      )}
    </AccountShell>
  );
}
