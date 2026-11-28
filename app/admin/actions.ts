'use server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { CONTENT_TAG } from '@/lib/content';
import { PREVIEW_COOKIE, isCode, previewSecret, signPreview } from '@/lib/country';
import { serverClient, serviceClient } from '@/lib/supabase';
import { SITE_SCHEMAS } from '@/lib/schemas';
import { canUse, type Area, type StaffRole } from '@/lib/roles';

type Json = Record<string, unknown>;

export async function requireAdmin(area?: Area) {
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/admin/login');
  const { data: ok } = await db.rpc('is_admin');
  let role: StaffRole | null = null;
  if (ok) {
    // Before phase3.sql is run there are no roles yet: every admin is an owner.
    const r = await db.rpc('staff_role');
    role = (r.error ? 'owner' : r.data || 'owner') as StaffRole;
  }
  if (area && ok && !canUse(role, area)) redirect('/admin?denied=' + area);
  return { db, user: data.user, isAdmin: !!ok, role };
}

async function guard(area: Area | null = 'content') {
  const ctx = await requireAdmin();
  if (!ctx.isAdmin) throw new Error('Your account is not an editor yet. Ask an administrator to add your email.');
  if (area && !canUse(ctx.role, area)) throw new Error('Your staff role does not include this. Ask an owner to change it.');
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
  const { db } = await guard('enquiries');
  const id = String(form.get('id'));
  const status = String(form.get('status'));
  const notes = String(form.get('notes') ?? '');
  await db.from('enquiries').update({ status, notes: notes || null }).eq('id', id);
  revalidateTag('enquiries');
}

/** Lets staff see the site as visitors from another country would. */
export async function setPreview(form: FormData) {
  await guard(null);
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

/* Staff (owners only) ------------------------------------------------------- */
const ROLES = ['owner', 'editor', 'enquiries', 'operations'];

export async function addStaff(form: FormData) {
  const { db } = await guard('staff');
  const email = String(form.get('email') || '').trim().toLowerCase();
  const role = String(form.get('role') || 'editor');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !ROLES.includes(role)) redirect('/admin/staff?error=' + encodeURIComponent('Enter a valid email and role.'));
  const { error } = await db.from('admins').upsert({ email, role });
  if (error) redirect('/admin/staff?error=' + encodeURIComponent(error.message));
  // Send a sign-in invite. Someone who already has a login just signs in as usual.
  let invited = false;
  try {
    const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
    const r = await serviceClient().auth.admin.inviteUserByEmail(email, site ? { redirectTo: `${site}/admin/auth/callback` } : undefined);
    invited = !r.error;
  } catch { /* no service key: they use "Forgot password" on the editor sign-in page */ }
  revalidatePath('/admin/staff');
  redirect('/admin/staff?added=' + (invited ? 'invited' : 'existing'));
}

export async function setStaffRole(form: FormData) {
  const { db, user } = await guard('staff');
  const email = String(form.get('email') || '');
  const role = String(form.get('role') || '');
  if (!ROLES.includes(role)) return;
  if (email.toLowerCase() === user.email?.toLowerCase() && role !== 'owner') redirect('/admin/staff?error=' + encodeURIComponent('You cannot remove your own owner role.'));
  const { error } = await db.from('admins').update({ role }).eq('email', email);
  if (error) redirect('/admin/staff?error=' + encodeURIComponent(error.message));
  revalidatePath('/admin/staff');
  redirect('/admin/staff?saved=1');
}

export async function removeStaff(form: FormData) {
  const { db, user } = await guard('staff');
  const email = String(form.get('email') || '');
  if (email.toLowerCase() === user.email?.toLowerCase()) redirect('/admin/staff?error=' + encodeURIComponent('You cannot remove yourself.'));
  const { error } = await db.from('admins').delete().eq('email', email);
  if (error) redirect('/admin/staff?error=' + encodeURIComponent(error.message));
  revalidatePath('/admin/staff');
  redirect('/admin/staff?removed=1');
}
