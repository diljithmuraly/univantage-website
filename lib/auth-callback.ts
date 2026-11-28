import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { serverClient } from './supabase';

/** Handles links from Supabase emails (confirm sign-up, invitations, password resets) for /admin or /account. */
export async function handleAuthCallback(req: NextRequest, area: 'admin' | 'account') {
  const sp = req.nextUrl.searchParams;
  const code = sp.get('code');
  const tokenHash = sp.get('token_hash');
  const type = sp.get('type') as EmailOtpType | null;
  let next = sp.get('next') || `/${area}`;
  if (!next.startsWith(`/${area}`)) next = `/${area}`;

  const db = await serverClient();
  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await db.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  if (!ok) return NextResponse.redirect(new URL(`/${area}/login?error=link`, req.url));
  if (type === 'invite' || type === 'recovery') next = `/${area}/password`;
  return NextResponse.redirect(new URL(next, req.url));
}
