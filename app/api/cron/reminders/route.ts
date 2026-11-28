import { NextResponse, type NextRequest } from 'next/server';
import { serviceClient } from '@/lib/supabase';
import { people, tell } from '@/lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const money = (n: number, c: string) => { try { return new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n); } catch { return `${c} ${n}`; } };

/**
 * Daily job (vercel.json): reminds families 7 days before a payment is due, on the due date,
 * and weekly while it is overdue; and nudges families with missing documents or forms 45 days before departure.
 */
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  }
  const db = serviceClient();
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const day = (d: string) => Math.round((new Date(d).getTime() - today.getTime()) / 864e5);
  let sent = 0;

  const { data: due } = await db.from('payments')
    .select('id, label, amount, currency, due_date, bookings!inner(id, ref, parent_id, status, students(full_name))')
    .eq('status', 'due').not('due_date', 'is', null).lte('due_date', new Date(today.getTime() + 7 * 864e5).toISOString().slice(0, 10));
  for (const p of due || []) {
    const b = p.bookings as unknown as { id: string; ref: string; parent_id: string; status: string; students: { full_name: string } };
    if (b.status === 'cancelled') continue;
    const d = day(p.due_date as string);
    const stage = d === 7 ? 'week' : d === 0 ? 'today' : d < 0 && (-d) % 7 === 0 ? `overdue-${-d}` : null;
    if (!stage) continue;
    const [person] = await people([b.parent_id]); if (!person) continue;
    const amount = money(Number(p.amount), p.currency);
    await tell(person, {
      kind: 'reminder', key: `due:${p.id}:${stage}`,
      subject: d > 0 ? `Payment due in 7 days: ${amount} · ${b.ref}` : d === 0 ? `Payment due today: ${amount} · ${b.ref}` : `Payment overdue: ${amount} · ${b.ref}`,
      title: d > 0 ? 'A friendly reminder.' : d === 0 ? 'Your payment is due today.' : 'Your payment is overdue.',
      lines: [`${p.label} of ${amount} for ${b.students?.full_name}’s program (booking ${b.ref}) ${d > 0 ? `is due on ${new Date(p.due_date as string).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : d === 0 ? 'is due today' : `was due ${-d} days ago`}.`, 'You can pay from your account, or reply to this email if you need help.'],
      cta: { label: 'Pay now', url: `/account/bookings/${b.id}` },
      whatsapp: `${p.label} of ${amount} for ${b.students?.full_name} (${b.ref}) ${d > 0 ? 'is due in 7 days' : d === 0 ? 'is due today' : 'is overdue'}. Pay here:`
    });
    sent++;
  }

  const soon = new Date(today.getTime() + 45 * 864e5).toISOString().slice(0, 10);
  const { data: bookings } = await db.from('bookings')
    .select('id, ref, parent_id, students(full_name), cohorts!inner(start_date), documents(kind, status), signatures(form)')
    .in('status', ['reserved', 'confirmed']).eq('cohorts.start_date', soon);
  for (const b of bookings || []) {
    const docs = new Set((b.documents as { kind: string; status: string }[]).filter((x) => x.status !== 'rejected').map((x) => x.kind));
    const missing = 3 - ['passport', 'photo', 'local'].filter((k) => docs.has(k)).length + (3 - (b.signatures as unknown[]).length);
    if (missing <= 0) continue;
    const [person] = await people([b.parent_id]); if (!person) continue;
    const name = (b.students as unknown as { full_name: string })?.full_name;
    await tell(person, {
      kind: 'reminder', key: `paperwork:${b.id}:45`, subject: `Paperwork needed for ${name}’s trip · ${b.ref}`,
      title: 'Six weeks to go.',
      lines: [`${missing} item${missing === 1 ? ' is' : 's are'} still needed for ${name}’s trip: documents to upload or forms to sign online. The visa application depends on them.`],
      cta: { label: 'Finish the paperwork', url: `/account/bookings/${b.id}` },
      whatsapp: `${missing} item(s) still needed for ${name}'s trip (${b.ref}). Please finish them here:`
    });
    sent++;
  }
  return NextResponse.json({ ok: true, reminders: sent });
}
