import Link from 'next/link';
import { notFound } from 'next/navigation';
import AccountShell from '@/components/AccountShell';
import { DocUploader, PayButton } from '@/components/account/BookingClient';
import { requireAccount, money, dateText, DOC_KINDS, FORMS, FORM_KINDS } from '@/lib/account';
import { getContent } from '@/lib/content';

const VISA: Record<string, string> = { not_started: 'After documents', preparing: 'Our team is preparing it', submitted: 'Submitted', approved: 'Approved', refused: 'Refused, we will be in touch', not_required: 'Not required' };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { db, user } = await requireAccount();
  const { data: b } = await db
    .from('bookings')
    .select('*, students(full_name, grade), cohorts(id, name, destination_slug, start_date, end_date, country), payments(*), documents(*), signatures(form, signer_name, signed_at)')
    .eq('id', id)
    .maybeSingle();
  if (!b) notFound();

  const { site, destinations, countries } = await getContent();
  const dest = destinations.find((d) => d.slug === b.cohorts?.destination_slug);
  const country = countries.find((c) => c.code === b.cohorts?.country) || countries[0];
  const isParent = b.parent_id === user.id;
  const active = b.status !== 'cancelled';

  const payments = [...(b.payments as { id: string; label: string; amount: number; currency: string; due_date: string | null; status: string; sort: number; paid_at: string | null; method: string | null }[])].sort((x, y) => x.sort - y.sort);
  const paid = payments.filter((p) => p.status === 'paid' || p.status === 'waived').reduce((a, p) => a + Number(p.amount), 0);
  const docs = b.documents as { id: string; kind: string; path: string; status: string; file_name: string | null; review_note: string | null; uploaded_at: string }[];
  const urls = new Map<string, string>();
  await Promise.all(docs.map(async (d) => { const { data } = await db.storage.from('documents').createSignedUrl(d.path, 3600); if (data) urls.set(d.id, data.signedUrl); }));
  const byKind = (k: string) => docs.filter((d) => d.kind === k).sort((x, y) => y.uploaded_at.localeCompare(x.uploaded_at)).map((d) => ({ ...d, url: urls.get(d.id) || null }));
  const sigs = new Map((b.signatures as { form: string; signer_name: string; signed_at: string }[]).map((s) => [s.form, s]));
  const docsDone = (['passport', 'photo', 'local'] as const).filter((k) => byKind(k).some((d) => d.status !== 'rejected')).length;

  const { data: updates } = await db.from('updates').select('id, created_at, title, body, author_name, scope, booking_id, cohort_id, school_id')
    .or(`booking_id.eq.${id},cohort_id.eq.${b.cohort_id}${b.school_id ? `,school_id.eq.${b.school_id}` : ''}`)
    .order('created_at', { ascending: false }).limit(10);

  const days = b.cohorts?.start_date ? Math.ceil((new Date(b.cohorts.start_date).getTime() - Date.now()) / 864e5) : null;
  const steps = [
    { t: 'Reserved', n: dateText(b.created_at), s: 'done' },
    { t: 'First payment', n: paid > 0 ? 'Received' : 'To secure the place', s: paid > 0 ? 'done' : 'now' },
    { t: 'Documents', n: `${docsDone} of 3 uploaded`, s: docsDone === 3 ? 'done' : paid > 0 ? 'now' : 'next' },
    { t: 'Forms signed', n: `${sigs.size} of 3`, s: sigs.size === 3 ? 'done' : 'next' },
    { t: 'Visa', n: VISA[b.visa_status] || '', s: ['approved', 'not_required'].includes(b.visa_status) ? 'done' : ['preparing', 'submitted'].includes(b.visa_status) ? 'now' : 'next' },
    { t: 'Travelling', n: days !== null && days > 0 ? `In ${days} days` : 'Daily updates', s: b.status === 'completed' ? 'done' : 'next' }
  ];
  const label = { passport: DOC_KINDS.passport, photo: DOC_KINDS.photo, local: { label: country.document.name, help: country.document.detail } };
  const banner = sp.booked ? 'Your place is reserved. Make the first payment to secure it.' : sp.signed ? `${FORMS[sp.signed as keyof typeof FORMS]?.title || 'Form'} signed. A copy is saved below.` : sp.paid ? 'Thank you. Your payment is being confirmed.' : sp.payment === 'failed' ? 'The payment did not go through. You have not been charged; please try again.' : '';

  return (
    <AccountShell>
      <p className="small" style={{ marginBottom: 20 }}><Link href="/account" className="textlink">← My account</Link></p>
      {banner && <p className="note" role="status" style={{ marginBottom: 30 }}>{banner}</p>}
      {!active && <p className="note" style={{ marginBottom: 30 }}>This booking is cancelled.</p>}

      <div className="trip">
        {dest && <img src={dest.data.cardImage} alt={dest.data.hero.alt} />}
        <div className="shade" />
        <div className="in">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="small" style={{ letterSpacing: '.17em' }}>{dest?.data.subject?.toUpperCase()}</span>
            <span className="serif" style={{ fontSize: 'clamp(40px, 5vw, 64px)' }}>{b.students?.full_name} · {dest?.data.name}</span>
            <span className="small">{b.cohorts?.name}{b.cohorts?.start_date ? ` · ${dateText(b.cohorts.start_date)} – ${dateText(b.cohorts.end_date)}` : ''} · Booking {b.ref}</span>
          </div>
          {days !== null && days > 0 && <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span className="serif" style={{ fontSize: 80, lineHeight: 1 }}>{days}</span><span className="small">days to go</span></div>}
        </div>
      </div>

      <ol className="steps" aria-label="Trip progress">
        {steps.map((s) => <li key={s.t} className={s.s}><span className="bar" /><b>{s.t}</b><span>{s.n}</span></li>)}
      </ol>

      <section className="acc-section split" style={{ gap: '6%' }}>
        <div>
          <div className="row"><p className="eyebrow" style={{ margin: 0 }}>PAYMENTS · {b.currency}</p><span className="muted small">{money(paid, b.currency)} of {money(b.total, b.currency)}</span></div>
          <div style={{ height: 3, background: 'rgba(23,42,58,.12)', margin: '0 0 8px' }}><div style={{ height: 3, width: `${Math.min(100, (paid / Math.max(1, Number(b.total))) * 100)}%`, background: 'var(--bronze)' }} /></div>
          {payments.map((p) => (
            <div key={p.id} className="acc-row">
              <span className="t"><b>{p.label}</b><span>{money(p.amount, p.currency)}{p.due_date ? ` · due ${dateText(p.due_date)}` : ''}</span></span>
              {p.status === 'paid' ? <span className="ok">Paid{p.paid_at ? ` ${dateText(p.paid_at)}` : ''}</span>
                : p.status === 'waived' ? <span className="ok">Waived</span>
                : p.status === 'processing' ? <span className="warn">Being confirmed</span>
                : isParent && active ? <PayButton paymentId={p.id} bookingUrl={`/account/bookings/${id}`} /> : <span className="muted small">Due</span>}
            </div>
          ))}
        </div>
        <div>
          <p className="eyebrow">DOCUMENTS TO UPLOAD</p>
          {(['passport', 'photo', 'local'] as const).map((k) => (
            <DocUploader key={k} bookingId={id} kind={k} label={label[k].label} help={label[k].help} docs={byKind(k)} canEdit={isParent && active} />
          ))}
          <p className="eyebrow" style={{ marginTop: 50 }}>FORMS TO SIGN ONLINE</p>
          {FORM_KINDS.map((f) => {
            const s = sigs.get(f);
            return (
              <div key={f} className="acc-row">
                <span className="t"><b>{FORMS[f].title}</b><span>{s ? `Signed by ${s.signer_name} on ${dateText(s.signed_at)}` : 'No printing or scanning needed'}</span></span>
                {s ? <a className="textlink" href={`/account/bookings/${id}/signed/${f}`} target="_blank" rel="noopener">Signed copy (PDF)</a>
                  : isParent && active ? <Link className="pill small" href={`/account/bookings/${id}/sign/${f}`}>Sign online</Link> : <span className="muted small">Parent signs</span>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="acc-section">
        <div className="acc-card dark" style={{ padding: '50px 5%', borderRadius: 30, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '40px 6%' }}>
          <div className="on-dark">
            <p className="eyebrow">UPDATES</p>
            {updates?.length ? updates.map((u) => (
              <div key={u.id} style={{ borderTop: '1px solid rgba(217,190,135,.4)', padding: '18px 0', display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 18 }}>{u.title}</span><span style={{ color: 'rgba(247,242,232,.75)', fontSize: 15, whiteSpace: 'pre-wrap' }}>{u.body}</span>
                <span className="small" style={{ color: 'var(--gold)' }}>{u.author_name ? `${u.author_name} · ` : ''}{dateText(u.created_at)}</span>
              </div>
            )) : <p style={{ color: 'rgba(247,242,232,.7)' }}>Messages from the travel manager and your school appear here.</p>}
          </div>
          <div className="on-dark">
            <p className="eyebrow">GETTING READY</p>
            {dest && <Link href={`/destinations/${dest.slug}#days`} style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(217,190,135,.4)', padding: '18px 0', fontSize: 18 }}>The ten days <span aria-hidden="true">→</span></Link>}
            {site.accounts.packing.map((k, i) => (
              <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, borderTop: '1px solid rgba(217,190,135,.25)', padding: '12px 0', fontSize: 15 }}>
                <input type="checkbox" style={{ width: 18, height: 18, accentColor: 'var(--gold)' }} />{k}
              </label>
            ))}
          </div>
        </div>
      </section>
    </AccountShell>
  );
}
