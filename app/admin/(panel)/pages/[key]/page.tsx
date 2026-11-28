import { notFound } from 'next/navigation';
import Editor from '@/components/admin/Editor';
import { SITE_SCHEMAS } from '@/lib/schemas';
import siteDefaults from '@/content/defaults/site.json';
import { requireAdmin, saveSite } from '../../../actions';

const PREVIEW: Record<string, string> = { home: '/', about: '/our-story', care: '/care-and-safety', global: '/' };

export default async function EditPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const schema = SITE_SCHEMAS[key];
  if (!schema) notFound();
  const { db } = await requireAdmin('content');
  const { data } = await db.from('site_content').select('data').eq('key', key).maybeSingle();
  const initial = { ...(siteDefaults as Record<string, object>)[key], ...((data?.data as object) || {}) };
  return (
    <>
      <h1>{schema.title}</h1>
      <p className="lead">{schema.description}</p>
      <Editor fields={schema.fields} initial={initial as Record<string, unknown>} save={saveSite.bind(null, key)} previewHref={PREVIEW[key]} />
    </>
  );
}
