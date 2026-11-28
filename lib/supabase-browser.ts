'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;
export function browserClient(): SupabaseClient {
  if (!client) client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)!);
  return client;
}

/** Upload a file to the public "media" bucket and return its public URL. */
export async function uploadMedia(file: File) {
  const db = browserClient();
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '');
  const path = `uploads/${new Date().toISOString().slice(0, 10)}/${Date.now().toString(36)}-${safe}`;
  const { error } = await db.storage.from('media').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
  if (error) throw error;
  return db.storage.from('media').getPublicUrl(path).data.publicUrl as string;
}
