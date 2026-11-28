import { notFound } from 'next/navigation';
import Editor from '@/components/admin/Editor';
import DestinationMeta from '@/components/admin/DestinationMeta';
import { DESTINATION_SCHEMA } from '@/lib/schemas';
import { requireAdmin, saveDestination } from '../../../actions';

export default async function EditDestination({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { db } = await requireAdmin('content');
  const { data } = await db.from('destinations').select('slug, sort, published, data').eq('slug', slug).maybeSingle();
  if (!data) notFound();
  const d = data.data as { name?: string };
  return (
    <>
      <h1>{d.name || slug}</h1>
      <p className="lead">The page at /destinations/{slug}. Fees and dates shown to visitors also depend on their country.</p>
      <DestinationMeta slug={slug} published={data.published} sort={data.sort} />
      <Editor
        fields={DESTINATION_SCHEMA}
        initial={data.data as Record<string, unknown>}
        save={saveDestination.bind(null, slug)}
        previewHref={`/destinations/${slug}`}
      />
    </>
  );
}
