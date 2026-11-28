import { NextResponse, type NextRequest } from 'next/server';
import { serverClient } from '@/lib/supabase';
import { ccEncrypt, CCAVENUE_URL } from '@/lib/payments';

export const runtime = 'nodejs';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends the family to CCAvenue's secure page with an encrypted request. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('p') || '';
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL('/account/login', req.url));
  const { data: p } = await db.from('payments').select('id, amount, currency, status, gateway_order, booking_id, bookings(parent_id)').eq('id', id).maybeSingle();
  const parent = (p?.bookings as unknown as { parent_id: string })?.parent_id;
  if (!p || parent !== auth.user.id || p.status !== 'due' || !p.gateway_order) return NextResponse.redirect(new URL('/account', req.url));
  const { data: profile } = await db.from('profiles').select('full_name, phone').eq('id', auth.user.id).maybeSingle();

  const origin = req.nextUrl.origin;
  const fields: Record<string, string> = {
    merchant_id: process.env.CCAVENUE_MERCHANT_ID || '',
    order_id: p.gateway_order,
    currency: p.currency,
    amount: Number(p.amount).toFixed(2),
    redirect_url: `${origin}/api/pay/ccavenue/response`,
    cancel_url: `${origin}/api/pay/ccavenue/response`,
    language: 'EN',
    billing_name: profile?.full_name || '',
    billing_email: auth.user.email || '',
    billing_tel: profile?.phone || '',
    merchant_param1: p.id,
    merchant_param2: p.booking_id
  };
  const enc = ccEncrypt(new URLSearchParams(fields).toString());
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Redirecting to secure payment…</title></head>
<body style="font-family:system-ui;background:#F7F2E8;color:#172A3A;display:grid;place-items:center;min-height:100vh">
<form id="f" method="post" action="${esc(CCAVENUE_URL())}"><input type="hidden" name="encRequest" value="${esc(enc)}"><input type="hidden" name="access_code" value="${esc(process.env.CCAVENUE_ACCESS_CODE || '')}">
<p>Taking you to the secure payment page…</p><noscript><button>Continue</button></noscript></form>
<script>document.getElementById('f').submit()</script></body></html>`;
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
