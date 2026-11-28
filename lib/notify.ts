import { serviceClient } from './supabase';

// Email via Resend (RESEND_API_KEY, EMAIL_FROM) and WhatsApp via Meta's Cloud API
// (WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TEMPLATE). Each channel switches on when its keys are set;
// without keys nothing is sent and the site works as before. Every send is logged in public.notifications,
// and a dedupe key makes sure the same message is never sent twice.

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.univantage.ae').replace(/\/$/, '');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const emailOn = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export const whatsappOn = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_TEMPLATE);

async function claim(channel: 'email' | 'whatsapp', recipient: string, kind: string, key: string | undefined, subject?: string) {
  if (!key) return true;
  const { data } = await serviceClient().from('notifications').upsert({ channel, recipient, kind, dedupe_key: `${channel}:${key}`, subject }, { onConflict: 'dedupe_key', ignoreDuplicates: true }).select('id');
  return !!data?.length;
}

async function log(channel: 'email' | 'whatsapp', recipient: string, kind: string, key: string | undefined, status: 'sent' | 'failed', error?: string, subject?: string) {
  const db = serviceClient();
  if (key) await db.from('notifications').update({ status, error: error?.slice(0, 500) || null }).eq('dedupe_key', `${channel}:${key}`);
  else await db.from('notifications').insert({ channel, recipient, kind, status, error: error?.slice(0, 500) || null, subject });
}

export function emailHtml(o: { title: string; lines: string[]; cta?: { label: string; url: string }; footer?: string }) {
  const url = (u: string) => (u.startsWith('http') ? u : SITE() + u);
  return `<!doctype html><html><body style="margin:0;background:#F7F2E8;font-family:Helvetica,Arial,sans-serif;color:#172A3A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F2E8;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#172A3A;padding:26px 36px"><img src="${SITE()}/media/logo-white.png" alt="Univantage" height="22" style="display:block;height:22px"><div style="color:#D9BE87;font-size:10px;letter-spacing:3px;margin-top:10px">SUMMER ABROAD</div></td></tr>
<tr><td style="padding:36px 36px 12px"><h1 style="margin:0 0 18px;font-family:Georgia,serif;font-weight:400;font-size:30px;line-height:1.15;color:#172A3A">${esc(o.title)}</h1>
${o.lines.map((l) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334">${esc(l).replace(/\n/g, '<br>')}</p>`).join('')}
${o.cta ? `<p style="margin:26px 0 8px"><a href="${esc(url(o.cta.url))}" style="display:inline-block;background:#92703B;color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:30px;font-size:14px">${esc(o.cta.label)}</a></p>` : ''}
</td></tr>
<tr><td style="padding:22px 36px 30px;font-size:12px;color:#56616A;border-top:1px solid #eee">${esc(o.footer || 'Summer Abroad by Univantage · Meccademia Education Institute, 209 Karama Centre, Dubai')}</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendEmail(o: { to: string | null | undefined; subject: string; html: string; kind: string; key?: string }) {
  if (!o.to || !emailOn()) return 'skipped';
  if (!(await claim('email', o.to, o.kind, o.key, o.subject))) return 'duplicate';
  try {
    const res = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [o.to], subject: o.subject, html: o.html, reply_to: process.env.EMAIL_REPLY_TO || undefined })
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    await log('email', o.to, o.kind, o.key, 'sent', undefined, o.subject);
    return 'sent';
  } catch (e) {
    await log('email', o.to, o.kind, o.key, 'failed', (e as Error).message, o.subject);
    console.error('email failed', o.kind, (e as Error).message);
    return 'failed';
  }
}

/** Sends the approved WhatsApp template with two values: the person's name and a short message. */
export async function sendWhatsApp(o: { to: string | null | undefined; name: string; message: string; kind: string; key?: string }) {
  const digits = (o.to || '').replace(/[^0-9]/g, '');
  if (digits.length < 8 || !whatsappOn()) return 'skipped';
  if (!(await claim('whatsapp', digits, o.kind, o.key))) return 'duplicate';
  try {
    const res = await fetch(`${process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v21.0'}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: digits, type: 'template',
        template: {
          name: process.env.WHATSAPP_TEMPLATE, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
          components: [{ type: 'body', parameters: [{ type: 'text', text: o.name.slice(0, 60) || 'there' }, { type: 'text', text: o.message.replace(/\s+/g, ' ').slice(0, 900) }] }]
        }
      })
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    await log('whatsapp', digits, o.kind, o.key, 'sent');
    return 'sent';
  } catch (e) {
    await log('whatsapp', digits, o.kind, o.key, 'failed', (e as Error).message);
    console.error('whatsapp failed', o.kind, (e as Error).message);
    return 'failed';
  }
}

type Person = { id: string; full_name: string; email: string | null; phone: string | null };

export async function people(ids: string[]): Promise<Person[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return [];
  const { data } = await serviceClient().from('profiles').select('id, full_name, email, phone').in('id', unique);
  return (data || []) as Person[];
}

/** Email and WhatsApp the same message to one person. */
export async function tell(p: Person, o: { kind: string; key: string; subject: string; title: string; lines: string[]; cta?: { label: string; url: string }; whatsapp?: string }) {
  const first = p.full_name.split(' ')[0] || 'there';
  await Promise.all([
    sendEmail({ to: p.email, subject: o.subject, html: emailHtml({ title: o.title, lines: [`Dear ${first},`, ...o.lines], cta: o.cta }), kind: o.kind, key: `${o.key}:${p.id}` }),
    o.whatsapp ? sendWhatsApp({ to: p.phone, name: first, message: `${o.whatsapp}${o.cta ? ` ${o.cta.url.startsWith('http') ? o.cta.url : SITE() + o.cta.url}` : ''}`, kind: o.kind, key: `${o.key}:${p.id}` }) : Promise.resolve('skipped')
  ]);
}

/** Never let a failed message break the action that triggered it. */
export async function safely(fn: () => Promise<unknown>) {
  try { await fn(); } catch (e) { console.error('notification error', e); }
}

// Events ---------------------------------------------------------------------------------

const money = (n: number, c: string) => { try { return new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n); } catch { return `${c} ${n}`; } };

async function bookingInfo(bookingId: string) {
  const { data } = await serviceClient().from('bookings').select('id, ref, parent_id, currency, total, students(full_name), cohorts(name, destination_slug)').eq('id', bookingId).maybeSingle();
  if (!data) return null;
  return {
    id: data.id as string, ref: data.ref as string, parent: data.parent_id as string, currency: data.currency as string, total: Number(data.total),
    student: (data.students as unknown as { full_name: string })?.full_name || '', cohort: (data.cohorts as unknown as { name: string })?.name || '',
    destination: ((data.cohorts as unknown as { destination_slug: string })?.destination_slug || '').replace(/^\w/, (c) => c.toUpperCase())
  };
}

export async function onBooked(bookingId: string) {
  const b = await bookingInfo(bookingId); if (!b) return;
  const [p] = await people([b.parent]); if (!p) return;
  await tell(p, {
    kind: 'booking', key: `booked:${b.id}`, subject: `Place reserved: ${b.student} · ${b.destination} (${b.ref})`,
    title: `${b.student}’s place is reserved.`,
    lines: [`We are holding a place for ${b.student} on ${b.destination}, ${b.cohort}. Booking reference ${b.ref}.`, 'Make the first payment to secure the place, then upload the passport and photo and sign the three forms online, all from your account.'],
    cta: { label: 'Open the booking', url: `/account/bookings/${b.id}` },
    whatsapp: `${b.student}'s place on ${b.destination} (${b.ref}) is reserved. Make the first payment to secure it:`
  });
}

export async function onPaid(paymentId: string) {
  const { data: pay } = await serviceClient().from('payments').select('id, label, amount, currency, booking_id').eq('id', paymentId).maybeSingle();
  if (!pay) return;
  const b = await bookingInfo(pay.booking_id); if (!b) return;
  const [p] = await people([b.parent]); if (!p) return;
  await tell(p, {
    kind: 'payment', key: `paid:${pay.id}`, subject: `Payment received: ${money(Number(pay.amount), pay.currency)} · ${b.ref}`,
    title: 'Thank you, payment received.',
    lines: [`We have received ${money(Number(pay.amount), pay.currency)} (${pay.label}) for ${b.student}’s ${b.destination} program, booking ${b.ref}.`, 'Your account shows what is paid and what comes next.'],
    cta: { label: 'View payments', url: `/account/bookings/${b.id}` },
    whatsapp: `We received ${money(Number(pay.amount), pay.currency)} (${pay.label}) for ${b.student}, booking ${b.ref}. Thank you.`
  });
}

export async function onDocumentRejected(documentId: string) {
  const { data: d } = await serviceClient().from('documents').select('id, kind, review_note, booking_id').eq('id', documentId).maybeSingle();
  if (!d) return;
  const b = await bookingInfo(d.booking_id); if (!b) return;
  const [p] = await people([b.parent]); if (!p) return;
  const label = { passport: 'passport bio page', photo: 'passport photograph', local: 'country document' }[d.kind as string] || 'document';
  await tell(p, {
    kind: 'document', key: `rejected:${d.id}`, subject: `Please upload the ${label} again · ${b.ref}`,
    title: `One document needs another look.`,
    lines: [`Please upload ${b.student}’s ${label} again.${d.review_note ? ` Our team’s note: ${d.review_note}` : ''}`],
    cta: { label: 'Upload again', url: `/account/bookings/${b.id}` },
    whatsapp: `Please upload ${b.student}'s ${label} again${d.review_note ? ` (${d.review_note})` : ''}:`
  });
}

export async function onUpdate(updateId: string) {
  const db = serviceClient();
  const { data: u } = await db.from('updates').select('*').eq('id', updateId).maybeSingle();
  if (!u) return;
  let q = db.from('bookings').select('id, parent_id').in('status', ['reserved', 'confirmed']);
  if (u.scope === 'cohort') q = q.eq('cohort_id', u.cohort_id);
  else if (u.scope === 'school') q = q.eq('school_id', u.school_id);
  else q = q.eq('id', u.booking_id);
  const { data: rows } = await q;
  const byParent = new Map<string, string>();
  for (const r of rows || []) byParent.set(r.parent_id, r.id);
  for (const p of await people([...byParent.keys()])) {
    await tell(p, {
      kind: 'update', key: `update:${u.id}`, subject: u.title, title: u.title,
      lines: [u.body, u.author_name ? `From ${u.author_name}` : ''].filter(Boolean),
      cta: { label: 'Open your account', url: `/account/bookings/${byParent.get(p.id)}` },
      whatsapp: `${u.title}: ${u.body}`
    });
  }
}

export async function onSchoolApproved(schoolId: string) {
  const db = serviceClient();
  const { data: s } = await db.from('schools').select('id, name, join_code, school_members(user_id)').eq('id', schoolId).maybeSingle();
  if (!s) return;
  for (const p of await people((s.school_members as { user_id: string }[]).map((m) => m.user_id))) {
    await tell(p, {
      kind: 'school', key: `school-approved:${s.id}`, subject: `${s.name} is approved on Summer Abroad`,
      title: 'Your school account is ready.',
      lines: [`${s.name} is approved. Your school code is ${s.join_code}.`, 'Share the invite message from your account with families. Their children appear in your tracker once they add the code.'],
      cta: { label: 'Open school account', url: '/account/school' },
      whatsapp: `${s.name} is approved on Summer Abroad. Your school code is ${s.join_code}.`
    });
  }
}

export async function onEnquiry(row: { kind: string; name: string; email: string; phone: string; country: string; interest: string; city: string; slot: string; message: string; campaign?: Record<string, string> }, alertTo: string | undefined) {
  const what = { enquiry: 'New enquiry', call: 'Counselling call booked', session: 'Info session sign-up' }[row.kind] || 'New enquiry';
  const lines = [
    `${row.name} · ${row.country}${row.city ? ` · ${row.city}` : ''}`,
    [row.phone && `WhatsApp ${row.phone}`, row.email].filter(Boolean).join(' · '),
    row.interest && `Interested in ${row.interest}`, row.slot && `Slot: ${row.slot}`, row.message && `“${row.message}”`,
    row.campaign && Object.keys(row.campaign).length ? `Source: ${Object.entries(row.campaign).map(([k, v]) => `${k}=${v}`).join(', ')}` : ''
  ].filter(Boolean) as string[];
  for (const to of (alertTo || process.env.STAFF_ALERT_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    await sendEmail({ to, subject: `${what}: ${row.name} (${row.country})`, html: emailHtml({ title: what, lines, cta: { label: 'Open enquiries', url: '/admin/enquiries' } }), kind: 'staff-alert' });
  }
  if (row.email) {
    const thanks = row.kind === 'call' ? `Your free counselling call is booked for ${row.slot}. A counsellor will confirm on WhatsApp.`
      : row.kind === 'session' ? `You are registered for ${row.slot}. We will send the joining link before the session.`
      : 'Thank you for your interest in Summer Abroad. An adviser will be in touch within one working day.';
    await sendEmail({ to: row.email, subject: row.kind === 'enquiry' ? 'Thank you for your enquiry' : row.kind === 'call' ? 'Your counselling call is booked' : 'Your info session seat is reserved', html: emailHtml({ title: 'Thank you.', lines: [`Dear ${row.name.split(' ')[0]},`, thanks], cta: { label: 'Explore the programs', url: '/#destinations' } }), kind: 'enquiry-reply' });
  }
}
