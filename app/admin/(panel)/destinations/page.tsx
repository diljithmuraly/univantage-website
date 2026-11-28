import SubmitButton from '@/components/ui/SubmitButton';
import Link from 'next/link';
import { requireAdmin, createDestination } from '../../actions';

export default async function Destinations() {
  const { db } = await requireAdmin('content');
  const { data } = await db.from('destinations').select('slug, sort, published, data, updated_at, updated_by').order('sort');
  return (
    <>
      <h1>Destinations</h1>
      <p className="lead">Each destination has its own page and a card on the homepage. Hidden destinations are not shown to visitors.</p>
      <div className="a-cards" style={{ marginBottom: 30 }}>
        {(data || []).map((d) => {
          const dd = d.data as { name?: string; subject?: string; cardImage?: string };
          return (
            <Link key={d.slug} href={`/admin/destinations/${d.slug}`} className="a-card" style={{ padding: 0, overflow: 'hidden' }}>
              {dd.cardImage && <img src={dd.cardImage} alt="" style={{ width: '100%', height: 130, objectFit: 'cover' }} />}
              <span style={{ padding: '14px 18px 18px', display: 'grid', gap: 4 }}>
                <b style={{ color: 'var(--ink)' }}>{dd.name}</b>
                <span>{dd.subject}</span>
                <span className={`a-pill${d.published ? ' new' : ''}`} style={{ justifySelf: 'start' }}>{d.published ? 'Live' : 'Hidden'}</span>
              </span>
            </Link>
          );
        })}
      </div>
      <form action={createDestination} className="a-filters">
        <input name="name" placeholder="New destination, e.g. South Africa" required />
        <SubmitButton className="a-btn">Add destination</SubmitButton>
        <span className="small muted">It starts hidden, as a copy of the first destination, so you can edit before it goes live.</span>
      </form>
    </>
  );
}
