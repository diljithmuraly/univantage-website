'use server';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { serverClient, serviceClient } from '@/lib/supabase';
import { requireAccount, FORMS, FORM_KINDS, fillConsent, type FormKind } from '@/lib/account';
import { getContent } from '@/lib/content';
import { after } from 'next/server';
import { onBooked, onUpdate, safely } from '@/lib/notify';

type Result = { ok: boolean; error?: string; message?: string };
const fail = (e: unknown): Result => ({ ok: false, error: e instanceof Error ? e.message : String((e as { message?: string })?.message || e) });

export async function accountSignOut() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect('/account/login');
}

export async function addChild(_: Result | null, form: FormData): Promise<Result> {
  try {
    const { db, user } = await requireAccount();
    const name = String(form.get('full_name') || '').trim();
    if (!name) return { ok: false, error: 'Please add your child’s name.' };
    const code = String(form.get('school_code') || '').trim();
    let school_id: string | null = null;
    if (code) {
      const { data } = await db.rpc('school_by_code', { code });
      school_id = data?.[0]?.id || null;
      if (!school_id) return { ok: false, error: 'We could not find a school with that code. Check it with the school, or leave it empty.' };
    }
    const { error } = await db.from('students').insert({
      parent_id: user.id,
      full_name: name,
      grade: String(form.get('grade') || '') || null,
      date_of_birth: String(form.get('date_of_birth') || '') || null,
      school_name: String(form.get('school_name') || '') || null,
      student_email: String(form.get('student_email') || '').trim().toLowerCase() || null,
      school_id
    });
    if (error) throw error;
    revalidatePath('/account');
    return { ok: true, message: 'Added.' };
  } catch (e) { return fail(e); }
}

export async function bookPlace(_: Result | null, form: FormData): Promise<Result> {
  let id: string | null = null;
  try {
    const { db } = await requireAccount();
    if (form.get('terms') !== 'on') return { ok: false, error: 'Please tick to accept the booking terms.' };
    const { data, error } = await db.rpc('book_place', { p_student: String(form.get('student')), p_cohort: String(form.get('cohort')) });
    if (error) throw error;
    id = data as string;
    const bid = id;
    after(() => safely(() => onBooked(bid)));
  } catch (e) {
    const msg = fail(e).error || '';
    return { ok: false, error: msg.includes('duplicate') ? 'This child already has a place in that cohort.' : msg };
  }
  redirect(`/account/bookings/${id}?booked=1`);
}

/** Records an online signature with the exact wording, time, IP and a fingerprint of the content. */
export async function signForm(_: Result | null, form: FormData): Promise<Result> {
  const bookingId = String(form.get('booking'));
  const kind = String(form.get('form')) as FormKind;
  try {
    if (!FORM_KINDS.includes(kind)) return { ok: false, error: 'Unknown form' };
    const { db, user } = await requireAccount();
    const { data: b } = await db
      .from('bookings')
      .select('id, parent_id, status, students(full_name), cohorts(name, destination_slug)')
      .eq('id', bookingId)
      .maybeSingle();
    if (!b || b.parent_id !== user.id) return { ok: false, error: 'Only the parent who made the booking can sign this.' };
    if (b.status === 'cancelled') return { ok: false, error: 'This booking is cancelled.' };

    const signer = String(form.get('signer') || '').trim();
    if (signer.length < 3) return { ok: false, error: 'Type your full name to sign.' };
    if (form.get('confirm') !== 'on') return { ok: false, error: 'Please tick the confirmation.' };

    const answers: Record<string, string> = {};
    for (const q of FORMS[kind].questions) {
      const v = String(form.get(q.k) || '').trim();
      if (q.required && !v) return { ok: false, error: `Please answer: ${q.label}` };
      answers[q.k] = v.slice(0, 2000);
    }

    const { site, destinations } = await getContent();
    const student = (b.students as unknown as { full_name: string })?.full_name || '';
    const cohort = b.cohorts as unknown as { name: string; destination_slug: string };
    const destination = destinations.find((d) => d.slug === cohort?.destination_slug)?.data.name || cohort?.destination_slug || '';
    const formText =
      kind === 'consent'
        ? fillConsent(site.accounts.consent, { student, destination, cohort: cohort?.name || '' })
        : kind === 'allergy' ? site.accounts.allergyIntro : site.accounts.medicalIntro;

    const h = await headers();
    const signedAt = new Date().toISOString();
    const hash = createHash('sha256').update(JSON.stringify({ bookingId, kind, formText, answers, signer, signedAt, userId: user.id })).digest('hex');

    const { error } = await serviceClient().from('signatures').upsert(
      {
        booking_id: bookingId, form: kind, answers, form_text: formText, signer_name: signer, signer_id: user.id, signed_at: signedAt,
        ip: (h.get('x-forwarded-for') || '').split(',')[0].trim() || null, user_agent: h.get('user-agent')?.slice(0, 300) || null, content_hash: hash
      },
      { onConflict: 'booking_id,form' }
    );
    if (error) throw error;
  } catch (e) { return fail(e); }
  redirect(`/account/bookings/${bookingId}?signed=${kind}`);
}

export async function postSchoolUpdate(_: Result | null, form: FormData): Promise<Result> {
  try {
    const { db, user, profile } = await requireAccount();
    const title = String(form.get('title') || '').trim();
    const body = String(form.get('body') || '').trim();
    if (!title || !body) return { ok: false, error: 'Add a subject and a message.' };
    const { data: up, error } = await db.from('updates').insert({ scope: 'school', school_id: String(form.get('school')), author_id: user.id, author_name: profile.full_name, title, body }).select('id').single();
    if (error) throw error;
    after(() => safely(() => onUpdate(up.id)));
    revalidatePath('/account');
    return { ok: true, message: 'Sent. Families see it in their account.' };
  } catch (e) { return fail(e); }
}

export async function updateSchool(_: Result | null, form: FormData): Promise<Result> {
  try {
    const { db } = await requireAccount();
    const { error } = await db.from('schools').update({
      name: String(form.get('name') || '').trim(),
      city: String(form.get('city') || '').trim() || null,
      curriculum: String(form.get('curriculum') || '').trim() || null
    }).eq('id', String(form.get('school')));
    if (error) throw error;
    revalidatePath('/account');
    return { ok: true, message: 'Saved.' };
  } catch (e) { return fail(e); }
}
