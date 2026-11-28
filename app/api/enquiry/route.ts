import { NextResponse, after, type NextRequest } from 'next/server';
import { onEnquiry, safely } from '@/lib/notify';
import { getContent } from '@/lib/content';
import { COUNTRY_HEADER } from '@/lib/country';
import { hasSupabase, publicClient } from '@/lib/supabase';

const KINDS = ['enquiry', 'call', 'session'] as const;
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (str(body.website)) return NextResponse.json({ ok: true }); // honeypot

  const kind = KINDS.includes(body.kind as (typeof KINDS)[number]) ? (body.kind as string) : 'enquiry';
  const row = {
    kind,
    country: req.headers.get(COUNTRY_HEADER) || 'INTL',
    name: str(body.name, 120),
    email: str(body.email, 200),
    phone: str(body.phone, 40),
    role: str(body.role, 60),
    interest: str(body.interest, 120),
    city: str(body.city, 80),
    slot: str(body.slot, 200),
    message: str(body.message, 2000),
    details: { grade: str(body.grade, 20), channel: str(body.channel, 40), page: str(body.page, 200) },
    campaign: Object.fromEntries(Object.entries((body.campaign as Record<string, unknown>) || {}).filter(([k]) => /^(utm_[a-z]+|gclid|fbclid|landing|referrer)$/.test(k)).map(([k, v]) => [k, str(v, 200)]))
  };
  if (!row.name || (!row.email && !row.phone)) {
    return NextResponse.json({ error: 'Please add your name and a way to reach you.' }, { status: 422 });
  }
  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
    return NextResponse.json({ error: 'Please check the email address.' }, { status: 422 });
  }
  if (!hasSupabase()) {
    console.warn('Supabase not configured; enquiry not stored', row);
    return NextResponse.json({ ok: true, stored: false });
  }
  let { error } = await publicClient().from('enquiries').insert(row);
  // Before phase3.sql adds the campaign column, save the enquiry without it.
  if (error && 'campaign' in row && /campaign/.test(error.message)) {
    const { campaign: _c, ...rest } = row as Record<string, unknown>;
    ({ error } = await publicClient().from('enquiries').insert(rest));
  }
  if (!error) after(async () => { const { site } = await getContent(); await safely(() => onEnquiry(row, site.global.alertEmail)); });
  if (error) {
    console.error('Enquiry insert failed', error);
    return NextResponse.json({ error: 'We could not send that just now. Please try WhatsApp.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
