import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import AccountShell from '@/components/AccountShell';
import ActionForm from '@/components/account/ActionForm';
import { requireAccount, FORMS, FORM_KINDS, fillConsent, type FormKind } from '@/lib/account';
import { getContent } from '@/lib/content';
import { signForm } from '../../../../actions';

export default async function SignPage({ params }: { params: Promise<{ id: string; form: string }> }) {
  const { id, form } = await params;
  if (!FORM_KINDS.includes(form as FormKind)) notFound();
  const kind = form as FormKind;
  const { db, user, profile } = await requireAccount();
  const { data: b } = await db.from('bookings').select('id, parent_id, students(full_name), cohorts(name, destination_slug)').eq('id', id).maybeSingle();
  if (!b) notFound();
  if (b.parent_id !== user.id) redirect(`/account/bookings/${id}`);
  const { data: existing } = await db.from('signatures').select('answers, signer_name').eq('booking_id', id).eq('form', kind).maybeSingle();

  const { site, destinations } = await getContent();
  const student = (b.students as unknown as { full_name: string })?.full_name || '';
  const cohort = b.cohorts as unknown as { name: string; destination_slug: string };
  const destination = destinations.find((d) => d.slug === cohort?.destination_slug)?.data.name || '';
  const def = FORMS[kind];
  const intro = kind === 'consent' ? fillConsent(site.accounts.consent, { student, destination, cohort: cohort?.name || '' }) : kind === 'allergy' ? site.accounts.allergyIntro : site.accounts.medicalIntro;
  const prev = (existing?.answers || {}) as Record<string, string>;
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <AccountShell>
      <p className="small" style={{ marginBottom: 20 }}><Link href={`/account/bookings/${id}`} className="textlink">← Back to {student}’s trip</Link></p>
      <p className="eyebrow">SIGN ONLINE · NO UPLOAD NEEDED</p>
      <h1 className="serif acc-title">{def.title}</h1>
      {existing && <p className="note" style={{ maxWidth: 720 }}>Already signed by {existing.signer_name}. Signing again replaces the earlier version.</p>}
      <ActionForm action={signForm} submit="Sign & submit" pendingText="Signing…" className="form" style={{ maxWidth: 720 }}>
        <input type="hidden" name="booking" value={id} />
        <input type="hidden" name="form" value={kind} />
        <div className={kind === 'consent' ? 'letter' : 'muted'}>{intro}</div>
        {def.questions.map((q) => (
          <label key={q.k} className="field">
            {q.label}{q.required ? ' *' : ''}
            {q.type === 'textarea' ? <textarea name={q.k} rows={3} required={q.required} defaultValue={prev[q.k]} />
              : q.type === 'select' ? <select name={q.k} required={q.required} defaultValue={prev[q.k]}>{q.options!.map((o) => <option key={o}>{o}</option>)}</select>
              : q.type === 'yesno' ? <select name={q.k} required={q.required} defaultValue={prev[q.k] || ''}><option value="" disabled>Choose…</option><option>No</option><option>Yes</option></select>
              : <input name={q.k} required={q.required} defaultValue={prev[q.k]} />}
          </label>
        ))}
        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 22, display: 'grid', gap: 14 }}>
          <label className="field">Type your full name to sign<input name="signer" required minLength={3} className="sig-input" defaultValue={profile.full_name} autoComplete="name" /></label>
          <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 14, color: 'var(--muted)' }}>
            <input type="checkbox" name="confirm" required style={{ width: 18, height: 18, marginTop: 3, accentColor: 'var(--bronze)' }} />
            I am {student}’s parent or legal guardian. I confirm this information is correct, and that typing my name is my electronic signature. Signed {today}.
          </label>
        </div>
      </ActionForm>
    </AccountShell>
  );
}
