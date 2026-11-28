export const MARKETS = ['IN', 'AE', 'NP', 'LK', 'BT'] as const;
export type CountryCode = (typeof MARKETS)[number] | 'INTL';
export const ALL_CODES: CountryCode[] = [...MARKETS, 'INTL'];

export const COUNTRY_HEADER = 'x-uv-country';
export const PREVIEW_COOKIE = 'uv_preview';
export const PREVIEW_HEADER = 'x-uv-preview';

/** Secret used to sign the staff preview cookie. Falls back to secrets the Vercel–Supabase integration already sets. */
export const previewSecret = () => process.env.PREVIEW_SECRET || process.env.SUPABASE_JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

/** Map an ISO country (from Vercel's x-vercel-ip-country header) to a site market. */
export function toMarket(iso: string | null | undefined): CountryCode {
  const c = (iso || '').toUpperCase();
  return (MARKETS as readonly string[]).includes(c) ? (c as CountryCode) : 'INTL';
}

export function isCode(v: string | null | undefined): v is CountryCode {
  return !!v && (ALL_CODES as string[]).includes(v);
}

async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

/** Staff-only preview cookie: "AE.<signature>". Visitors cannot forge it without PREVIEW_SECRET. */
export async function signPreview(code: CountryCode, secret: string) {
  return `${code}.${await hmac(code, secret)}`;
}

export async function readPreview(cookie: string | undefined, secret: string | undefined): Promise<CountryCode | null> {
  if (!cookie || !secret) return null;
  const [code, sig] = cookie.split('.');
  if (!isCode(code) || !sig) return null;
  return (await hmac(code, secret)) === sig ? code : null;
}
