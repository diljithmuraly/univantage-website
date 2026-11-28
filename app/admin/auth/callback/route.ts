import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { serverClient } from '@/lib/supabase';

// Handles links from Supabase emails: sign-in links, invitations and password resets.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const code = sp.get('code');
  const tokenHash = sp.get('token_hash');
  const type = sp.get('type') as EmailOtpType | null;
  let next = sp.get('next') || '/admin';
  if (!next.startsWith('/admin')) next = '/admin';

  const db = await serverClient();
  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await db.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  if (!ok) return NextResponse.redirect(new URL('/admin/login?error=link', req.url));
  if (type === 'invite' || type === 'recovery') next = '/admin/password';
  return NextResponse.redirect(new URL(next, req.url));
}
