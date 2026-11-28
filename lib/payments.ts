import { createCipheriv, createDecipheriv, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { serviceClient } from './supabase';

/** Which way a family pays, by currency and by which gateway keys are configured. */
export function gatewayFor(currency: string): 'razorpay' | 'ccavenue' | 'manual' {
  if (currency === 'INR' && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return 'razorpay';
  if (currency === 'AED' && process.env.CCAVENUE_MERCHANT_ID && process.env.CCAVENUE_ACCESS_CODE && process.env.CCAVENUE_WORKING_KEY) return 'ccavenue';
  return 'manual';
}

export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a); const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Marks a payment as received (server only) and confirms the booking on its first payment. Safe to call twice. */
export async function markPaid(paymentId: string, method: string, ref: string, amountPaid?: number) {
  const db = serviceClient();
  const { data: p } = await db.from('payments').select('id, booking_id, amount, status').eq('id', paymentId).maybeSingle();
  if (!p) throw new Error('Payment not found');
  if (p.status === 'paid') return p;
  if (amountPaid !== undefined && Math.abs(Number(p.amount) - amountPaid) > 0.5) throw new Error(`Amount mismatch for ${paymentId}`);
  await db.from('payments').update({ status: 'paid', method, gateway_ref: ref, paid_at: new Date().toISOString(), recorded_by: method }).eq('id', paymentId);
  await db.from('bookings').update({ status: 'confirmed' }).eq('id', p.booking_id).eq('status', 'reserved');
  return p;
}

// Razorpay -----------------------------------------------------------------------
export async function razorpayOrder(amount: number, currency: string, receipt: string, notes: Record<string, string>) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(amount * 100), currency, receipt: receipt.slice(0, 40), notes })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.description || 'Razorpay order failed');
  return json as { id: string; amount: number; currency: string };
}

export function razorpaySignatureOk(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '').update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature);
}

export function razorpayWebhookOk(body: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  return safeEqual(createHmac('sha256', secret).update(body).digest('hex'), signature);
}

// CCAvenue (UAE) ---------------------------------------------------------------------
// CCAvenue's documented scheme: AES-128-CBC, key = MD5(working key), fixed IV 00..0f, hex encoded.
const IV = Buffer.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
const ccKey = () => createHash('md5').update(process.env.CCAVENUE_WORKING_KEY || '').digest();

export function ccEncrypt(plain: string) {
  const c = createCipheriv('aes-128-cbc', ccKey(), IV);
  return Buffer.concat([c.update(plain, 'utf8'), c.final()]).toString('hex');
}

export function ccDecrypt(hex: string) {
  const d = createDecipheriv('aes-128-cbc', ccKey(), IV);
  return Buffer.concat([d.update(Buffer.from(hex, 'hex')), d.final()]).toString('utf8');
}

export const CCAVENUE_URL = () =>
  process.env.CCAVENUE_URL || 'https://secure.ccavenue.ae/transaction/transaction.do?command=initiateTransaction';
