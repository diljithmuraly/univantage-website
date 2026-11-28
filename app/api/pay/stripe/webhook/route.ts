import { NextResponse, type NextRequest } from 'next/server';
import { markPaid, stripeWebhookOk } from '@/lib/payments';

export const runtime = 'nodejs';

// Stripe Dashboard → Developers → Webhooks: https://YOUR-DOMAIN/api/pay/stripe/webhook, event checkout.session.completed.
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!stripeWebhookOk(raw, req.headers.get('stripe-signature') || '')) return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  const evt = JSON.parse(raw);
  if (evt.type === 'checkout.session.completed' || evt.type === 'checkout.session.async_payment_succeeded') {
    const s = evt.data?.object;
    if (s?.payment_status === 'paid' && s?.metadata?.payment_id) {
      try { await markPaid(s.metadata.payment_id, 'stripe', s.payment_intent || s.id, Number(s.amount_total) / 100); }
      catch (e) { console.error('stripe webhook', e); return NextResponse.json({ error: 'Could not record' }, { status: 500 }); }
    }
  }
  return NextResponse.json({ received: true });
}
