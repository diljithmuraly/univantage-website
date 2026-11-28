import { notFound } from 'next/navigation';
import Editor from '@/components/admin/Editor';
import { COUNTRY_SCHEMA } from '@/lib/schemas';
import { requireAdmin, saveCountry } from '../../../actions';
import countryDefaults from '@/content/defaults/countries.json';

export default async function EditCountry({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { db } = await requireAdmin('content');
  const { data } = await db.from('countries').select('code, data').eq('code', code).maybeSingle();
  if (!data) notFound();
  const d = data.data as { name?: string };
  return (
    <>
      <h1>{d.name} <span className="a-pill">{code}</span></h1>
      <p className="lead">What visitors from {code === 'INTL' ? 'every other country' : d.name} see across the website.</p>
      <Editor fields={COUNTRY_SCHEMA} initial={{ ...(countryDefaults.find((c) => c.code === code)?.data || {}), ...(data.data as Record<string, unknown>) }} save={saveCountry.bind(null, code)} />
    </>
  );
}
