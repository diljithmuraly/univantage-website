import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import AccountShell from '@/components/AccountShell';
import ActionForm from '@/components/account/ActionForm';
import CopyButton from '@/components/account/CopyButton';
import { requireAccount, money, dateText } from '@/lib/account';
import { getContent } from '@/lib/content';
import { postSchoolUpdate, updateSchool } from '../actions';

type Row = { booking_id: string; ref: string; student: string; grade: string | null; cohort: string; destination: string; status: string; visa_status: string; paid: number; total: number; currency: string; payments_due: number; docs_done: number; forms_done: number; parent_name: string | null; parent_phone: string | null };

export default async function SchoolAccount({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const sp = await searchParams;
  const { db, profile } = await requireAccount();
  if (profile.role !== 'school') redirect('/account');
  const { data: schools } = await db.from('schools').select('*').limit(1);
  const school = schools?.[0];
  const { site, destinations } = await getContent();

  if (!school) {
    return <AccountShell school><h1 className="serif acc-title">School account</h1><p className="note">We could not find your school. Please contact us on WhatsApp.</p></AccountShell>;
  }
  if (school.status !== 'approved') {
    return (
      <AccountShell school>
        <p className="eyebrow">{school.name.toUpperCase()}</p>
        <h1 className="serif acc-title">Thank you for registering.</h1>
        <p className="acc-lead">{school.status === 'rejected' ? 'We could not approve this school account. Please contact us so we can help.' : 'Our team is reviewing your school account, usually within one working day. You will then see your school code, invite link and student tracker here.'}</p>
      </AccountShell>
    );
  }

  const { data } = await db.rpc('school_tracker', { p_school: school.id });
  const all = (data || []) as Row[];
  const rows = all.filter((r) => !sp.filter || (sp.filter === 'payment' && r.payments_due > 0) || (sp.filter === 'documents' && (r.docs_done < 3 || r.forms_done < 3)) || (sp.filter === 'ready' && r.docs_done >= 3 && r.forms_done >= 3 && Number(r.paid) >= Number(r.total)));
  const per = Math.max(1, Number(site.accounts.teacherRule) || 10);
  const students = all.length;
  const teachers = Math.floor(students / per);
  const toNext = per - (students % per);
  const h = await headers();
  const origin = `${h.get('x-forwarded-proto') || 'https'}://${h.get('host')}`;
  const invite = `${origin}/account/register?school=${school.join_code}`;
  const destName = (slug: string) => destinations.find((d) => d.slug === slug)?.data.name || slug;
  const kpis = [
    { v: students, l: 'Students booked' },
    { v: all.filter((r) => Number(r.paid) >= Number(r.total)).length, l: 'Paid in full' },
    { v: all.filter((r) => r.docs_done >= 3 && r.forms_done >= 3).length, l: 'Paperwork complete' },
    { v: all.filter((r) => r.visa_status === 'approved').length, l: 'Visas approved' }
  ];

  return (
    <AccountShell school>
      <p className="eyebrow">{school.name.toUpperCase()} · SCHOOL ACCOUNT</p>
      <h1 className="serif acc-title">Your students,<br /><em>at a glance.</em></h1>
      <p className="acc-lead">{site.accounts.schoolWelcome}</p>

      <div className="grid g4" style={{ marginBottom: 50 }}>
        {kpis.map((k) => <div className="ruled" key={k.l}><span className="stat-num" style={{ fontSize: 56 }}>{k.v}</span><span className="muted">{k.l}</span></div>)}
      </div>

      <div className="acc-grid">
        <div className="acc-card dark">
          <p className="eyebrow" style={{ color: 'var(--gold)', margin: 0 }}>TEACHERS TRAVEL FREE</p>
          <h3>{teachers} teacher place{teachers === 1 ? '' : 's'} earned.</h3>
          <div className="dots" aria-hidden="true">{Array.from({ length: per }, (_, i) => <span key={i} className={i < students % per ? 'on' : ''} />)}</div>
          <span style={{ color: 'rgba(247,242,232,.75)', fontSize: 15 }}>{toNext} more student{toNext === 1 ? '' : 's'} unlock{toNext === 1 ? 's' : ''} teacher place {teachers + 1}. One teacher travels free for every {per} students. This is only visible to your school.</span>
        </div>
        <div className="acc-card" style={{ background: 'var(--wash)' }}>
          <p className="eyebrow" style={{ margin: 0 }}>INVITE YOUR FAMILIES</p>
          <span className="muted" style={{ fontSize: 15 }}>Families who add your school code to their child’s profile appear in your tracker.</span>
          <span style={{ fontSize: 40, letterSpacing: '.16em', fontWeight: 500 }}>{school.join_code}</span>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ flex: '1 1 240px', border: '1px dashed rgba(23,42,58,.35)', borderRadius: 30, padding: '12px 18px', fontSize: 13, wordBreak: 'break-all' }}>{invite}</span>
            <CopyButton text={`Join ${school.name} on Summer Abroad by Univantage. Create a family account at ${invite} and add the school code ${school.join_code} to your child’s profile.`} label="Copy invite message" />
          </div>
        </div>
      </div>

      <section className="acc-section">
        <div className="row">
          <p className="eyebrow" style={{ margin: 0 }}>STUDENTS</p>
          <div className="tabs" style={{ margin: 0 }}>
            {[['', 'All'], ['payment', 'Payment due'], ['documents', 'Paperwork missing'], ['ready', 'Ready']].map(([k, l]) => (
              <a key={k} href={k ? `?filter=${k}` : '?'} className={`chip${(sp.filter || '') === k ? ' on' : ''}`}>{l}</a>
            ))}
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead><tr><th>STUDENT</th><th>PROGRAM</th><th>PAYMENT</th><th>DOCUMENTS</th><th>FORMS</th><th>VISA</th><th>PARENT</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.booking_id}>
                  <td><span className="serif" style={{ fontSize: 22 }}>{r.student}</span><br /><span className="muted small">{r.grade} · {r.ref}</span></td>
                  <td>{destName(r.destination)}<br /><span className="muted small">{r.cohort}</span></td>
                  <td className={r.payments_due > 0 ? 'warn' : ''}>{money(r.paid, r.currency)} / {money(r.total, r.currency)}{r.payments_due > 0 && <><br /><span className="small">Payment due</span></>}</td>
                  <td className={r.docs_done < 3 ? 'warn' : ''}>{r.docs_done} / 3</td>
                  <td className={r.forms_done < 3 ? 'warn' : ''}>{r.forms_done} / 3</td>
                  <td className="muted">{r.visa_status.replace('_', ' ')}</td>
                  <td>{r.parent_name}<br />{r.parent_phone && <a className="small textlink" href={`https://wa.me/${r.parent_phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener">{r.parent_phone}</a>}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="muted">{all.length ? 'No students match this filter.' : 'No students yet. Share your invite message with families.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="acc-section split" style={{ gap: '6%' }}>
        <div>
          <p className="eyebrow">MESSAGE FAMILIES</p>
          <h2 className="serif h4" style={{ marginBottom: 20 }}>One message,<br /><em>every family.</em></h2>
          <p className="muted" style={{ margin: 0 }}>Sent to every family whose child is linked to your school. It appears in their account, under Updates.</p>
        </div>
        <ActionForm action={postSchoolUpdate} submit="Send to families" pendingText="Sending…" resetOnOk>
          <input type="hidden" name="school" value={school.id} />
          <label className="field">Subject<input name="title" required placeholder="e.g. Consent letters due Friday" /></label>
          <label className="field">Message<textarea name="body" rows={4} required /></label>
        </ActionForm>
      </section>

      <section className="acc-section split" style={{ gap: '6%' }}>
        <div><p className="eyebrow">SCHOOL DETAILS</p><p className="muted" style={{ margin: 0 }}>Registered {dateText(school.created_at)}.</p></div>
        <ActionForm action={updateSchool} submit="Save details">
          <input type="hidden" name="school" value={school.id} />
          <label className="field">School name<input name="name" defaultValue={school.name} required /></label>
          <label className="field">City<input name="city" defaultValue={school.city || ''} /></label>
          <label className="field">Curriculum<input name="curriculum" defaultValue={school.curriculum || ''} /></label>
        </ActionForm>
      </section>
    </AccountShell>
  );
}
