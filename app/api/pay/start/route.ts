import { NextResponse, type NextRequest } from 'next/server';
import { serverClient, serviceClient } from '@/lib/supabase';
import { gatewayFor, razorpayOrder, stripeCheckout } from '@/lib/payments';
import { getContent } from '@/lib/content';
import { money } from '@/lib/account';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const { paymentId } = await req.json().catch(() => ({}));
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });

  const { data: p } = await db
    .from('payments')
    .select('id, label, amount, currency, status, sort, link_url, booking_id, bookings(id, ref, parent_id, status, cohorts(country, name), students(full_name))')
    .eq('id', String(paymentId || ''))
    .maybeSingle();
  const b = p?.bookings as unknown as { id: string; ref: string; parent_id: string; status: string; cohorts: { country: string; name: string }; students: { full_name: string } } | undefined;
  if (!p || !b || b.parent_id !== auth.user.id) return NextResponse.json({ error: 'Payment not found.' }, { status: 404 });
  if (p.status !== 'due') return NextResponse.json({ error: 'This payment is already being processed or paid.' }, { status: 409 });
  if (b.status === 'cancelled') return NextResponse.json({ error: 'This booking is cancelled.' }, { status: 409 });

  const gateway = gatewayFor(p.currency);
  const reference = `${b.ref}-${p.sort + 1}`;

  try {
    if (gateway === 'razorpay') {
      const order = await razorpayOrder(Number(p.amount), p.currency, reference, { payment_id: p.id, booking: b.ref });
      await serviceClient().from('payments').update({ gateway_order: order.id }).eq('id', p.id);
      const { data: profile } = await db.from('profiles').select('full_name, phone').eq('id', auth.user.id).maybeSingle();
      return NextResponse.json({
        gateway: 'razorpay', key: process.env.RAZORPAY_KEY_ID, order_id: order.id, amount: order.amount, currency: order.currency,
        name: 'Summer Abroad by Univantage', description: `${p.label} · ${b.students?.full_name} · ${b.ref}`,
        prefill: { name: profile?.full_name || '', email: auth.user.email || '', contact: profile?.phone || '' }
      });
    }
    if (gateway === 'ccavenue') {
      await serviceClient().from('payments').update({ gateway_order: reference }).eq('id', p.id);
      return NextResponse.json({ gateway: 'redirect', url: `/api/pay/ccavenue/redirect?p=${p.id}` });
    }
    if (gateway === 'stripe') {
      const session = await stripeCheckout({ amount: Number(p.amount), currency: p.currency, label: `${p.label} · ${b.students?.full_name} · ${b.ref}`, paymentId: p.id, bookingId: b.id, email: auth.user.email || undefined, origin: req.nextUrl.origin });
      await serviceClient().from('payments').update({ gateway_order: session.id }).eq('id', p.id);
      return NextResponse.json({ gateway: 'redirect', url: session.url });
    }
    const { countries } = await getContent();
    const country = countries.find((c) => c.code === b.cohorts?.country) || countries[0];
    return NextResponse.json({ gateway: 'manual', bank: country.bankDetails || 'Please contact us for bank details.', link: p.link_url || null, reference, amount: money(p.amount, p.currency) });
  } catch (e) {
    console.error('payment start failed', e);
    return NextResponse.json({ error: 'The payment could not start. Please try again in a moment.' }, { status: 502 });
  }
}
