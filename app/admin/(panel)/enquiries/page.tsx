import SubmitButton from '@/components/ui/SubmitButton';
import { requireAdmin, updateEnquiry } from '../../actions';

const KINDS: Record<string, string> = { enquiry: 'Enquiry', call: 'Counselling call', session: 'Info session' };
const STATUSES = ['new', 'contacted', 'booked', 'closed'];

export default async function Enquiries({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { db } = await requireAdmin('enquiries');
  let q = db.from('enquiries').select('*').order('created_at', { ascending: false }).limit(300);
  if (sp.kind) q = q.eq('kind', sp.kind);
  if (sp.status) q = q.eq('status', sp.status);
  if (sp.country) q = q.eq('country', sp.country);
  if (sp.q) q = q.or(`name.ilike.%${sp.q.replace(/[%,]/g, '')}%,email.ilike.%${sp.q.replace(/[%,]/g, '')}%,phone.ilike.%${sp.q.replace(/[%,]/g, '')}%`);
  const { data, error } = await q;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <h1>Enquiries</h1>
      <p className="lead">Everything sent from the website: enquiries, counselling call bookings and info-session sign-ups.</p>
      <form className="a-filters">
        <input name="q" placeholder="Search name, email or phone" defaultValue={sp.q} />
        <select name="kind" defaultValue={sp.kind || ''}><option value="">All types</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="status" defaultValue={sp.status || ''}><option value="">Any status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select name="country" defaultValue={sp.country || ''}><option value="">All countries</option>{['IN', 'AE', 'NP', 'LK', 'BT', 'INTL'].map((c) => <option key={c}>{c}</option>)}</select>
        <SubmitButton className="a-ghost">Filter</SubmitButton>
        <a className="a-link" href={`/admin/enquiries/export${qs ? `?${qs}` : ''}`}>Download CSV</a>
      </form>
      {error && <p className="a-note">{error.message}</p>}
      <table className="a-table">
        <thead><tr><th>When</th><th>Who</th><th>Details</th><th>Status &amp; notes</th></tr></thead>
        <tbody>
          {(data || []).map((e) => (
            <tr key={e.id}>
              <td style={{ whiteSpace: 'nowrap' }}>{new Date(e.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })}<br /><span className="a-pill">{KINDS[e.kind] || e.kind}</span></td>
              <td>
                <b>{e.name}</b> <span className="a-pill">{e.country}</span><br />
                {e.role && <>{e.role}<br /></>}
                {e.phone && <><a href={`https://wa.me/${String(e.phone).replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener">{e.phone}</a><br /></>}
                {e.email && <a href={`mailto:${e.email}`}>{e.email}</a>}
              </td>
              <td>
                {e.interest && <>Interest: {e.interest}<br /></>}
                {e.city && <>From: {e.city}<br /></>}
                {e.slot && <>Slot: {e.slot}<br /></>}
                {e.details?.grade && <>{e.details.grade}<br /></>}
                {e.details?.channel && <>By {e.details.channel}<br /></>}
                {e.message && <em style={{ color: 'var(--muted)' }}>“{e.message}”<br /></em>}
                {e.campaign && Object.keys(e.campaign).length > 0 && <span className="a-pill">{[e.campaign.utm_source, e.campaign.utm_campaign].filter(Boolean).join(' · ') || (e.campaign.gclid ? 'Google Ads' : e.campaign.fbclid ? 'Meta Ads' : e.campaign.referrer ? new URL(e.campaign.referrer).hostname : e.campaign.landing)}</span>}
              </td>
              <td>
                <form action={updateEnquiry} style={{ display: 'grid', gap: 6 }}>
                  <input type="hidden" name="id" value={e.id} />
                  <select name="status" defaultValue={e.status}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                  <input name="notes" defaultValue={e.notes || ''} placeholder="Notes" />
                  <SubmitButton className="a-ghost" style={{ justifySelf: 'start', padding: '6px 14px' }}>Save</SubmitButton>
                </form>
              </td>
            </tr>
          ))}
          {!data?.length && <tr><td colSpan={4}>Nothing here yet.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
