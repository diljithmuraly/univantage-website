import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { FORMS, type FormKind } from './account';

type Sig = { form: string; answers: Record<string, string>; form_text: string; signer_name: string; signed_at: string; ip: string | null; content_hash: string };
type Info = { ref: string; student: string; cohort: string; destination: string };

const INK = rgb(0.09, 0.165, 0.227);
const MUTED = rgb(0.34, 0.38, 0.42);
const BRONZE = rgb(0.573, 0.439, 0.231);

/** Standard PDF fonts only cover Latin-1; replace anything else so the PDF never fails. */
const safe = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, '?');

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  for (const para of safe(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) > width && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

export async function signedPdf(sig: Sig, info: Info) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  let page: PDFPage = pdf.addPage([595, 842]);
  const margin = 56;
  const width = 595 - margin * 2;
  let y = 842 - margin;

  const ensure = (h: number) => { if (y - h < margin) { page = pdf.addPage([595, 842]); y = 842 - margin; } };
  const text = (t: string, opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; gap?: number } = {}) => {
    const font = opts.font || regular; const size = opts.size || 10.5;
    for (const line of wrap(t, font, size, width)) { ensure(size + 4); page.drawText(line, { x: margin, y: y - size, size, font, color: opts.color || INK }); y -= size + 4; }
    y -= opts.gap ?? 6;
  };

  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), 'public/media/logo-ink.png')));
    const h = 18; const w = (logo.width / logo.height) * h;
    page.drawImage(logo, { x: margin, y: y - h, width: w, height: h });
    y -= h + 22;
  } catch { /* logo is optional */ }

  const def = FORMS[sig.form as FormKind];
  text('SUMMER ABROAD BY UNIVANTAGE', { size: 8, color: BRONZE, gap: 4 });
  text(def?.title || sig.form, { font: bold, size: 20, gap: 12 });
  text(`Student: ${info.student}    Program: ${info.destination} - ${info.cohort}    Booking: ${info.ref}`, { size: 9.5, color: MUTED, gap: 16 });

  if (sig.form_text) text(sig.form_text, { size: 11, gap: 16 });
  for (const q of def?.questions || []) {
    text(q.label, { font: bold, size: 9.5, color: MUTED, gap: 2 });
    text(sig.answers[q.k] || '-', { size: 11, gap: 10 });
  }

  ensure(120);
  y -= 10;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + width, y }, thickness: 0.6, color: MUTED });
  y -= 30;
  page.drawText(safe(sig.signer_name), { x: margin, y, size: 26, font: italic, color: INK });
  y -= 18;
  text(`Signed electronically by ${sig.signer_name} on ${new Date(sig.signed_at).toUTCString()}`, { size: 9.5, color: MUTED, gap: 2 });
  text(`IP address: ${sig.ip || 'not recorded'}`, { size: 8.5, color: MUTED, gap: 2 });
  text(`Fingerprint (SHA-256): ${sig.content_hash}`, { size: 7.5, color: MUTED, gap: 2 });

  pdf.setTitle(`${def?.title || 'Form'} - ${info.student}`);
  pdf.setAuthor('Summer Abroad by Univantage');
  return pdf.save();
}
