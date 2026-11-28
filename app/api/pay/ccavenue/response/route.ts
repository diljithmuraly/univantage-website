import { NextResponse, type NextRequest } from 'next/server';
import { serviceClient } from '@/lib/supabase';
import { ccDecrypt, markPaid } from '@/lib/payments';

export const runtime = 'nodejs';

/** CCAvenue posts the encrypted result here after payment (success, failure or cancel). */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  let data: URLSearchParams;
  try { data = new URLSearchParams(ccDecrypt(String(form.get('encResp') || ''))); } catch { return NextResponse.redirect(new URL('/account?payment=failed', req.url), 303); }

  const order = data.get('order_id') || '';
  const { data: p } = await serviceClient().from('payments').select('id, booking_id').eq('gateway_order', order).maybeSingle();
  if (!p) return NextResponse.redirect(new URL('/account?payment=failed', req.url), 303);
  const back = new URL(`/account/bookings/${p.booking_id}`, req.url);

  if (data.get('order_status') === 'Success' && data.get('merchant_param1') === p.id) {
    try { await markPaid(p.id, 'ccavenue', data.get('tracking_id') || order, Number(data.get('amount'))); back.searchParams.set('paid', '1'); }
    catch (e) { console.error('ccavenue', e); back.searchParams.set('payment', 'failed'); }
  } else {
    back.searchParams.set('payment', 'failed');
  }
  return NextResponse.redirect(back, 303);
}
