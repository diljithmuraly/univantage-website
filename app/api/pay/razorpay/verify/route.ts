import { NextResponse, type NextRequest } from 'next/server';
import { serverClient, serviceClient } from '@/lib/supabase';
import { markPaid, razorpaySignatureOk } from '@/lib/payments';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (!razorpaySignatureOk(String(b.razorpay_order_id), String(b.razorpay_payment_id), String(b.razorpay_signature))) {
    return NextResponse.json({ error: 'Signature check failed' }, { status: 400 });
  }
  const { data: p } = await serviceClient().from('payments').select('id, gateway_order').eq('id', String(b.paymentId)).maybeSingle();
  if (!p || p.gateway_order !== b.razorpay_order_id) return NextResponse.json({ error: 'Order does not match' }, { status: 400 });
  await markPaid(p.id, 'razorpay', String(b.razorpay_payment_id));
  return NextResponse.json({ ok: true });
}
