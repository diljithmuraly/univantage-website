import { NextResponse, type NextRequest } from 'next/server';
import { markPaid, razorpayWebhookOk } from '@/lib/payments';

export const runtime = 'nodejs';

// Razorpay Dashboard → Webhooks: https://YOUR-DOMAIN/api/pay/razorpay/webhook, events payment.captured and order.paid.
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!razorpayWebhookOk(raw, req.headers.get('x-razorpay-signature') || '')) return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  const evt = JSON.parse(raw);
  if (evt.event === 'payment.captured' || evt.event === 'order.paid') {
    const pay = evt.payload?.payment?.entity;
    const id = pay?.notes?.payment_id;
    if (id) {
      try { await markPaid(id, 'razorpay', pay.id, Number(pay.amount) / 100); } catch (e) { console.error('razorpay webhook', e); return NextResponse.json({ error: 'Could not record' }, { status: 500 }); }
    }
  }
  return NextResponse.json({ ok: true });
}
