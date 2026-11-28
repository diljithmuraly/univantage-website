import SubmitButton from '@/components/ui/SubmitButton';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { requireAdmin, setPreview } from '../actions';
import { PREVIEW_COOKIE, readPreview, previewSecret, ALL_CODES } from '@/lib/country';
import { SITE_SCHEMAS } from '@/lib/schemas';
import { canUse } from '@/lib/roles';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ preview?: string; denied?: string }> }) {
  const sp = await searchParams;
  const { db, role } = await requireAdmin();
  const can = (a: Parameters<typeof canUse>[1]) => canUse(role, a);
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ count: newCount }, { count: weekCount }, { data: recent }, { count: docsToCheck }, { count: schoolsPending }, { count: bookingsCount }] = await Promise.all([
    db.from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    db.from('enquiries').select('id', { count: 'exact', head: true }).gte('created_at', since),
    db.from('enquiries').select('id, created_at, kind, name, country, interest').order('created_at', { ascending: false }).limit(6),
    db.from('documents').select('id', { count: 'exact', head: true }).eq('status', 'uploaded'),
    db.from('schools').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    db.from('bookings').select('id', { count: 'exact', head: true }).neq('status', 'cancelled')
  ]);
  const preview = await readPreview((await cookies()).get(PREVIEW_COOKIE)?.value, previewSecret());

  return (
    <>
      <h1>Good to see you.</h1>
      {sp.denied && <p className="a-note">Your staff role ({role}) doesn’t include that section. Ask an owner if you need it.</p>}
      <p className="lead">Edit the website, and follow up on enquiries. Changes go live as soon as you save.</p>

      <div className="a-cards" style={{ marginBottom: 30 }}>
        {can('enquiries') && <>
          <Link href="/admin/enquiries?status=new" className="a-card"><span>New enquiries</span><span className="a-num">{newCount ?? 0}</span></Link>
          <Link href="/admin/enquiries" className="a-card"><span>Enquiries this week</span><span className="a-num">{weekCount ?? 0}</span></Link>
        </>}
        {can('operations') && <>
          <Link href="/admin/bookings" className="a-card"><span>Bookings</span><span className="a-num">{bookingsCount ?? 0}</span></Link>
          <Link href="/admin/bookings" className="a-card"><span>Documents to check</span><span className="a-num">{docsToCheck ?? 0}</span></Link>
          <Link href="/admin/schools" className="a-card"><span>Schools to approve</span><span className="a-num">{schoolsPending ?? 0}</span></Link>
        </>}
      </div>

      {can('content') && <>
      <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>Edit the website</h2>
      <div className="a-cards" style={{ marginBottom: 30 }}>
        {Object.entries(SITE_SCHEMAS).map(([k, s]) => (
          <Link key={k} href={`/admin/pages/${k}`} className="a-card"><b>{s.title}</b><span>{s.description}</span></Link>
        ))}
        <Link href="/admin/destinations" className="a-card"><b>Destinations</b><span>Each program page: photos, ten days, questions, fees.</span></Link>
        <Link href="/admin/countries" className="a-card"><b>Countries, fees &amp; dates</b><span>What visitors from each country see: fee, cohorts, cities, payment.</span></Link>
      </div>
      </>}

      <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>See the site as another country</h2>
      <p className="lead" style={{ marginBottom: 12 }}>Visitors only ever see their own country. To check another version, pick it here; it applies to your browser only, for 8 hours.</p>
      <form action={setPreview} className="a-filters">
        <select name="code" defaultValue={preview || ''}>
          <option value="">My real location</option>
          {ALL_CODES.map((c) => <option key={c} value={c}>{c === 'INTL' ? 'International (all other countries)' : c}</option>)}
        </select>
        <SubmitButton className="a-ghost">Apply</SubmitButton>
        {preview && <><span className="a-pill new">Previewing {preview}</span><a className="a-link" href="/" target="_blank" rel="noopener">Open the website ↗</a></>}
      </form>
      {sp.preview === 'nosecret' && <p className="a-note">Preview needs a secret: add <code>PREVIEW_SECRET</code> in Vercel → Settings → Environment Variables, then redeploy.</p>}

      {can('enquiries') && <>
      <h2 style={{ fontSize: 18, margin: '30px 0 12px' }}>Latest enquiries</h2>
      <table className="a-table">
        <thead><tr><th>When</th><th>Type</th><th>Name</th><th>Country</th><th>Interest</th></tr></thead>
        <tbody>
          {(recent || []).map((e) => (
            <tr key={e.id}><td>{new Date(e.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{e.kind}</td><td>{e.name}</td><td>{e.country}</td><td>{e.interest}</td></tr>
          ))}
          {!recent?.length && <tr><td colSpan={5}>No enquiries yet.</td></tr>}
        </tbody>
      </table>
      </>}
    </>
  );
}
