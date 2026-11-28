import { NextResponse, type NextRequest } from 'next/server';
import { serverClient } from '@/lib/supabase';
import { getContent } from '@/lib/content';
import { signedPdf } from '@/lib/signed-pdf';

export const runtime = 'nodejs';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string; form: string }> }) {
  const { id, form } = await params;
  const db = await serverClient();
  const { data: user } = await db.auth.getUser();
  if (!user.user) return NextResponse.redirect(new URL('/account/login', _.url));
  // Row level security means this only returns rows the person may see (their family, or staff).
  const { data: b } = await db.from('bookings').select('ref, students(full_name), cohorts(name, destination_slug)').eq('id', id).maybeSingle();
  const { data: sig } = await db.from('signatures').select('*').eq('booking_id', id).eq('form', form).maybeSingle();
  if (!b || !sig) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { destinations } = await getContent();
  const cohort = b.cohorts as unknown as { name: string; destination_slug: string };
  const student = (b.students as unknown as { full_name: string })?.full_name || '';
  const bytes = await signedPdf(sig, { ref: b.ref, student, cohort: cohort?.name || '', destination: destinations.find((d) => d.slug === cohort?.destination_slug)?.data.name || '' });
  return new NextResponse(Buffer.from(bytes), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${form}-${b.ref}.pdf"`, 'Cache-Control': 'private, no-store' }
  });
}
