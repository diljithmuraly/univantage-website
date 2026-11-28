'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from './actions';

async function staff() {
  const ctx = await requireAdmin();
  if (!ctx.isAdmin) throw new Error('Not an editor');
  return ctx;
}
const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const must = <T extends { error: { message: string } | null }>(r: T) => { if (r.error) throw new Error(r.error.message); return r; };
const n = (f: FormData, k: string) => Number(String(f.get(k) ?? '').replace(/[^0-9.]/g, '')) || 0;

export async function saveCohort(form: FormData) {
  const { db } = await staff();
  const schedule = [];
  for (let i = 0; i < 8; i++) {
    const label = s(form, `label_${i}`);
    const amount = n(form, `amount_${i}`);
    if (label && amount) schedule.push({ label, amount, due: s(form, `due_${i}`) || null });
  }
  const row = {
    destination_slug: s(form, 'destination_slug'),
    country: s(form, 'country'),
    name: s(form, 'name'),
    start_date: s(form, 'start_date') || null,
    end_date: s(form, 'end_date') || null,
    capacity: Math.max(1, n(form, 'capacity') || 30),
    currency: s(form, 'currency'),
    fee: n(form, 'fee') || schedule.reduce((a, x) => a + x.amount, 0),
    schedule,
    status: s(form, 'status') || 'draft'
  };
  const id = s(form, 'id');
  const { data, error } = id
    ? await db.from('cohorts').update(row).eq('id', id).select('id').single()
    : await db.from('cohorts').insert(row).select('id').single();
  if (error) throw new Error(error.message);
  revalidatePath('/admin/cohorts');
  redirect(`/admin/cohorts/${data.id}?saved=1`);
}

export async function saveBooking(form: FormData) {
  const { db } = await staff();
  const id = s(form, 'id');
  must(await db.from('bookings').update({ status: s(form, 'status'), visa_status: s(form, 'visa_status'), admin_notes: s(form, 'admin_notes') || null }).eq('id', id));
  revalidatePath(`/admin/bookings/${id}`);
}

export async function savePayment(form: FormData) {
  const { db, user } = await staff();
  const id = s(form, 'id');
  const status = s(form, 'status');
  const patch: Record<string, unknown> = { status, method: s(form, 'method') || null, gateway_ref: s(form, 'gateway_ref') || null, link_url: s(form, 'link_url') || null, recorded_by: user.email };
  if (status === 'paid') patch.paid_at = s(form, 'paid_at') ? new Date(s(form, 'paid_at')).toISOString() : new Date().toISOString();
  if (status === 'due') patch.paid_at = null;
  const { data: p } = must(await db.from('payments').update(patch).eq('id', id).select('booking_id').single());
  if (p && status === 'paid') await db.from('bookings').update({ status: 'confirmed' }).eq('id', p.booking_id).eq('status', 'reserved');
  revalidatePath(`/admin/bookings/${s(form, 'booking')}`);
}

export async function addPayment(form: FormData) {
  const { db } = await staff();
  const booking = s(form, 'booking');
  const { count } = await db.from('payments').select('id', { count: 'exact', head: true }).eq('booking_id', booking);
  must(await db.from('payments').insert({ booking_id: booking, label: s(form, 'label') || 'Payment', amount: n(form, 'amount'), currency: s(form, 'currency'), due_date: s(form, 'due_date') || null, sort: count || 0 }));
  revalidatePath(`/admin/bookings/${booking}`);
}

export async function reviewDocument(form: FormData) {
  const { db } = await staff();
  must(await db.from('documents').update({ status: s(form, 'status'), review_note: s(form, 'review_note') || null }).eq('id', s(form, 'id')));
  revalidatePath(`/admin/bookings/${s(form, 'booking')}`);
}

export async function postUpdate(form: FormData) {
  const { db, user } = await staff();
  const scope = s(form, 'scope') as 'cohort' | 'booking' | 'school';
  const target = s(form, 'target');
  const title = s(form, 'title'); const body = s(form, 'body');
  if (!title || !body) return;
  must(await db.from('updates').insert({ scope, cohort_id: scope === 'cohort' ? target : null, booking_id: scope === 'booking' ? target : null, school_id: scope === 'school' ? target : null, author_id: user.id, author_name: s(form, 'author') || 'Univantage team', title, body }));
  revalidatePath(s(form, 'back') || '/admin');
}

export async function setSchoolStatus(form: FormData) {
  const { db } = await staff();
  must(await db.from('schools').update({ status: s(form, 'status') }).eq('id', s(form, 'id')));
  revalidatePath('/admin/schools');
}
