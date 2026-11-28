import { NextResponse, type NextRequest } from 'next/server';
import { serverClient } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  if (code) {
    const db = await serverClient();
    await db.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL('/admin', req.url));
}
