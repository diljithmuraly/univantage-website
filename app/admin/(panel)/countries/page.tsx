import Link from 'next/link';
import { requireAdmin } from '../../actions';

export default async function Countries() {
  const { db } = await requireAdmin('content');
  const { data } = await db.from('countries').select('code, data').order('sort');
  return (
    <>
      <h1>Countries, fees &amp; dates</h1>
      <p className="lead">The website shows each visitor only their own country, worked out from where they are browsing. Visitors from any other country see “International”.</p>
      <div className="a-cards">
        {(data || []).map((c) => {
          const d = c.data as { name?: string; fee?: string; window?: string; cities?: string[] };
          return (
            <Link key={c.code} href={`/admin/countries/${c.code}`} className="a-card">
              <b>{d.name} <span className="a-pill">{c.code}</span></b>
              <span>{d.fee}</span>
              <span>{d.window}</span>
              <span>{d.cities?.length ? d.cities.join(' · ') : 'No departure cities'}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
