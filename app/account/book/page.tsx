import Link from 'next/link';
import { redirect } from 'next/navigation';
import AccountShell from '@/components/AccountShell';
import ActionForm from '@/components/account/ActionForm';
import { requireAccount, money, dateText } from '@/lib/account';
import { getContent } from '@/lib/content';
import { bookPlace } from '../actions';

type Cohort = { id: string; name: string; destination_slug: string; start_date: string | null; end_date: string | null; capacity: number; currency: string; fee: number; schedule: { label: string; amount: number; due?: string }[] };

export default async function Book({ searchParams }: { searchParams: Promise<{ student?: string; destination?: string }> }) {
  const sp = await searchParams;
  const { db, profile } = await requireAccount();
  if (profile.role !== 'parent') redirect('/account');
  const { site, destinations, countries } = await getContent();
  const countryName = countries.find((c) => c.code === profile.country)?.name || 'your country';

  const [{ data: students }, { data: cohorts }, { data: seats }] = await Promise.all([
    db.from('students').select('id, full_name').order('created_at'),
    db.from('cohorts').select('*').eq('status', 'open').eq('country', profile.country).order('start_date'),
    db.rpc('cohort_seats')
  ]);
  const taken = new Map<string, number>(((seats || []) as { cohort_id: string; taken: number }[]).map((s) => [s.cohort_id, Number(s.taken)]));
  const list = ((cohorts || []) as Cohort[]).filter((c) => !sp.destination || c.destination_slug === sp.destination);

  if (!students?.length) {
    return (
      <AccountShell>
        <h1 className="serif acc-title">First, add your child.</h1>
        <p className="acc-lead">Add who is travelling, then come back to choose a program.</p>
        <Link href="/account" className="pill">Add a child</Link>
      </AccountShell>
    );
  }

  return (
    <AccountShell>
      <p className="eyebrow">RESERVE A PLACE</p>
      <h1 className="serif acc-title">Choose a program.</h1>
      <p className="acc-lead">Programs and fees for families {profile.country === 'INTL' ? 'joining from abroad' : `in ${countryName}`}. A place is held for you as soon as you book, and confirmed once the first payment is made.</p>

      {list.length === 0 ? (
        <p className="note">Booking for your country opens soon. <Link href="/#talk" className="textlink">Talk to an adviser</Link> to hold a place.</p>
      ) : (
        <ActionForm action={bookPlace} submit="Reserve this place" pendingText="Reserving…" className="form" style={{ maxWidth: 'none' }}>
          <label className="field" style={{ maxWidth: 420 }}>Who is travelling?
            <select name="student" defaultValue={sp.student}>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
          </label>
          <div role="radiogroup" aria-label="Program" style={{ display: 'grid', gap: 14, marginTop: 10 }}>
            {list.map((c, i) => {
              const d = destinations.find((x) => x.slug === c.destination_slug);
              const left = c.capacity - (taken.get(c.id) || 0);
              return (
                <label key={c.id} className="acc-card" style={{ flexDirection: 'row', gap: 20, alignItems: 'center', cursor: left > 0 ? 'pointer' : 'not-allowed', opacity: left > 0 ? 1 : 0.5, flexWrap: 'wrap' }}>
                  <input type="radio" name="cohort" value={c.id} required disabled={left <= 0} defaultChecked={i === 0 && left > 0} style={{ width: 20, height: 20, accentColor: 'var(--bronze)' }} />
                  {d && <img src={d.data.cardImage} alt="" style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 12 }} />}
                  <span style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span className="serif" style={{ fontSize: 32 }}>{d?.data.name}</span>
                    <span className="small muted">{d?.data.subject} · {c.name}{c.start_date ? ` · ${dateText(c.start_date)} – ${dateText(c.end_date)}` : ''}</span>
                    <span className="small muted">{c.schedule.map((s) => `${s.label} ${money(s.amount, c.currency)}${s.due ? ` by ${dateText(s.due)}` : ''}`).join(' · ')}</span>
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <span className="serif" style={{ fontSize: 34 }}>{money(c.fee, c.currency)}</span>
                    <span className={left <= 5 ? 'warn' : 'ok'}>{left > 0 ? `${left} place${left === 1 ? '' : 's'} left` : 'Full'}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 14, color: 'var(--muted)', marginTop: 10, maxWidth: 760 }}>
            <input type="checkbox" name="terms" required style={{ width: 18, height: 18, marginTop: 3, accentColor: 'var(--bronze)' }} />
            <span>{site.accounts.terms} <Link href="/care-and-safety#documents" className="textlink" target="_blank">Care, documents &amp; cancellations</Link></span>
          </label>
        </ActionForm>
      )}
    </AccountShell>
  );
}
