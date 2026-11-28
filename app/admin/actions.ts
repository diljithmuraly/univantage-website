'use server';
import { revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { CONTENT_TAG } from '@/lib/content';
import { PREVIEW_COOKIE, isCode, previewSecret, signPreview } from '@/lib/country';
import { serverClient } from '@/lib/supabase';
import { SITE_SCHEMAS } from '@/lib/schemas';

type Json = Record<string, unknown>;

export async function requireAdmin() {
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/admin/login');
  const { data: ok } = await db.rpc('is_admin');
  return { db, user: data.user, isAdmin: !!ok };
}

async function guard() {
  const ctx = await requireAdmin();
  if (!ctx.isAdmin) throw new Error('Your account is not an editor yet. Ask an administrator to add your email.');
  return ctx;
}

const done = (error?: { message: string } | null) => {
  if (error) return { ok: false, error: error.message };
  revalidateTag(CONTENT_TAG);
  return { ok: true };
};

export async function saveSite(key: string, data: Json) {
  if (!(key in SITE_SCHEMAS)) return { ok: false, error: 'Unknown page' };
  try {
    const { db, user } = await guard();
    const { error } = await db.from('site_content').upsert({ key, data, updated_by: user.email });
    return done(error);
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}

export async function saveDestination(slug: string, data: Json) {
  try {
    const { db, user } = await guard();
    const { error } = await db.from('destinations').update({ data, updated_by: user.email }).eq('slug', slug);
    return done(error);
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}

export async function setDestinationMeta(slug: string, meta: { published?: boolean; sort?: number }) {
  const { db, user } = await guard();
  const { error } = await db.from('destinations').update({ ...meta, updated_by: user.email }).eq('slug', slug);
  return done(error);
}

export async function createDestination(form: FormData) {
  const { db, user } = await guard();
  const name = String(form.get('name') || '').trim();
  const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) return;
  const { data: template } = await db.from('destinations').select('data').order('sort').limit(1).maybeSingle();
  const base = (template?.data as Json) || {};
  const { count } = await db.from('destinations').select('slug', { count: 'exact', head: true });
  await db.from('destinations').insert({
    slug, sort: count || 0, published: false, updated_by: user.email,
    data: { ...base, name, seoTitle: `${name} | Summer Abroad by Univantage`, hero: { ...(base.hero as Json), eyebrow: `THE SUMMER ABROAD COLLECTION 2027 · ${name.toUpperCase()}` } }
  });
  revalidateTag(CONTENT_TAG);
  redirect(`/admin/destinations/${slug}`);
}

export async function deleteDestination(slug: string) {
  const { db } = await guard();
  const { error } = await db.from('destinations').delete().eq('slug', slug);
  if (!error) { revalidateTag(CONTENT_TAG); redirect('/admin/destinations'); }
  return done(error);
}

export async function saveCountry(code: string, data: Json) {
  if (!isCode(code)) return { ok: false, error: 'Unknown country' };
  try {
    const { db, user } = await guard();
    const { error } = await db.from('countries').update({ data, updated_by: user.email }).eq('code', code);
    return done(error);
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}

export async function updateEnquiry(form: FormData) {
  const { db } = await guard();
  const id = String(form.get('id'));
  const status = String(form.get('status'));
  const notes = String(form.get('notes') ?? '');
  await db.from('enquiries').update({ status, notes: notes || null }).eq('id', id);
  revalidateTag('enquiries');
}

/** Lets staff see the site as visitors from another country would. */
export async function setPreview(form: FormData) {
  await guard();
  const code = String(form.get('code') || '');
  const store = await cookies();
  const secret = previewSecret();
  if (isCode(code)) {
    if (!secret) redirect('/admin?preview=nosecret');
    store.set(PREVIEW_COOKIE, await signPreview(code, secret), { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 60 * 60 * 8 });
    redirect(`/admin?preview=${code}`);
  }
  store.delete(PREVIEW_COOKIE);
  redirect('/admin?preview=off');
}

export async function signOut() {
  const db = await serverClient();
  await db.auth.signOut();
  (await cookies()).delete(PREVIEW_COOKIE);
  redirect('/admin/login');
}
