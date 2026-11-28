'use client';
// Browser helpers for lead forms: remembers where a visitor first came from (ads, campaigns)
// and reports conversions to Google Analytics / Meta when those are set up.

const KEY = 'uv-campaign';
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];

export function captureCampaign() {
  try {
    const sp = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const p of PARAMS) { const v = sp.get(p); if (v) found[p] = v.slice(0, 200); }
    const existing = window.localStorage.getItem(KEY);
    if (Object.keys(found).length || !existing) {
      const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer.slice(0, 200) : '';
      if (Object.keys(found).length || ref) {
        window.localStorage.setItem(KEY, JSON.stringify({ ...found, landing: window.location.pathname, ...(ref ? { referrer: ref } : {}) }));
      }
    }
  } catch { /* storage unavailable */ }
}

export function readCampaign(): Record<string, string> {
  try { return JSON.parse(window.localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}

declare global { interface Window { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void } }

export function trackLead(kind: string, value?: string) {
  try { window.gtag?.('event', 'generate_lead', { lead_type: kind, item_name: value }); } catch {}
  try { window.fbq?.('track', 'Lead', { content_category: kind, content_name: value }); } catch {}
}

export async function sendLead(payload: Record<string, unknown>) {
  const res = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, campaign: readCampaign() }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Something went wrong');
  trackLead(String(payload.kind || 'enquiry'), String(payload.interest || ''));
}
