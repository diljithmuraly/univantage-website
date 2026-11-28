import { NextResponse, type NextRequest } from 'next/server';
import { serverClient } from '@/lib/supabase';

const COLS = ['created_at', 'kind', 'status', 'country', 'name', 'email', 'phone', 'role', 'interest', 'city', 'slot', 'message', 'notes', 'utm_source', 'utm_medium', 'utm_campaign', 'landing'] as const;
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: NextRequest) {
  const db = await serverClient();
  const { data: ok } = await db.rpc('is_admin');
  if (!ok) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  const sp = req.nextUrl.searchParams;
  let q = db.from('enquiries').select('*').order('created_at', { ascending: false }).limit(5000);
  for (const k of ['kind', 'status', 'country'] as const) { const v = sp.get(k); if (v) q = q.eq(k, v); }
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const csv = [COLS.join(','), ...(data || []).map((r) => COLS.map((c) => cell(c in r ? r[c as keyof typeof r] : (r.campaign || {})[c])).join(','))].join('\n');
  return new NextResponse('﻿' + csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"` }
  });
}
