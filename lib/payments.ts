import { createCipheriv, createDecipheriv, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { serviceClient } from './supabase';
import { onPaid, safely } from './notify';

/** Which way a family pays, by currency and by which gateway keys are configured. */
export function gatewayFor(currency: string): 'razorpay' | 'ccavenue' | 'stripe' | 'manual' {
  if (currency === 'INR' && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return 'razorpay';
  if (currency === 'AED' && process.env.CCAVENUE_MERCHANT_ID && process.env.CCAVENUE_ACCESS_CODE && process.env.CCAVENUE_WORKING_KEY) return 'ccavenue';
  // Stripe covers USD (Nepal, Sri Lanka, Bhutan, international) and any currency without its own gateway
  if (process.env.STRIPE_SECRET_KEY) return 'stripe';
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
  await safely(() => onPaid(paymentId));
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

// Stripe ---------------------------------------------------------------------------------
const STRIPE_API = () => process.env.STRIPE_API_URL || 'https://api.stripe.com/v1';

export async function stripeCheckout(o: { amount: number; currency: string; label: string; paymentId: string; bookingId: string; email?: string; origin: string }) {
  const f = new URLSearchParams({
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': o.currency.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(Math.round(o.amount * 100)),
    'line_items[0][price_data][product_data][name]': o.label.slice(0, 120),
    'metadata[payment_id]': o.paymentId,
    'payment_intent_data[metadata][payment_id]': o.paymentId,
    success_url: `${o.origin}/account/bookings/${o.bookingId}?paid=1`,
    cancel_url: `${o.origin}/account/bookings/${o.bookingId}?payment=failed`
  });
  if (o.email) f.set('customer_email', o.email);
  const res = await fetch(`${STRIPE_API()}/checkout/sessions`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: f });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'Stripe checkout failed');
  return json as { id: string; url: string };
}

/** Verifies Stripe's webhook signature (t=…,v1=…) without the Stripe library. */
export function stripeWebhookOk(body: string, header: string, toleranceSec = 300) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('=') as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
  return header.split(',').filter((kv) => kv.startsWith('v1=')).some((kv) => safeEqual(expected, kv.slice(3)));
}
