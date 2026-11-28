import { unstable_cache } from 'next/cache';
import { headers } from 'next/headers';
import { cache } from 'react';
import siteDefaults from '@/content/defaults/site.json';
import countryDefaults from '@/content/defaults/countries.json';
import destinationDefaults from '@/content/defaults/destinations.json';
import { COUNTRY_HEADER, PREVIEW_HEADER, isCode, type CountryCode } from './country';
import { hasSupabase, publicClient } from './supabase';

export type Site = typeof siteDefaults;
export type SiteKey = keyof Site;
export type Country = (typeof countryDefaults)[number]['data'] & { code: CountryCode };
export type DestinationData = (typeof destinationDefaults)[number]['data'] & { fees?: Record<string, { fee?: string; note?: string }> };
export type Destination = { slug: string; sort: number; published: boolean; data: DestinationData };

export const CONTENT_TAG = 'content';

/** Merge saved content over defaults so a new field never breaks the page. */
function merge<T>(base: T, over: unknown): T {
  if (over === null || over === undefined) return base;
  if (Array.isArray(base) || Array.isArray(over) || typeof base !== 'object' || typeof over !== 'object') return over as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) out[k] = merge((base as Record<string, unknown>)[k], v);
  return out as T;
}

const loadAll = unstable_cache(
  async () => {
    if (!hasSupabase()) return null;
    const db = publicClient();
    const [site, countries, destinations] = await Promise.all([
      db.from('site_content').select('key, data'),
      db.from('countries').select('code, sort, data').order('sort'),
      db.from('destinations').select('slug, sort, published, data').order('sort')
    ]);
    if (site.error || countries.error || destinations.error) {
      console.error('Supabase read failed', site.error || countries.error || destinations.error);
      return null;
    }
    return { site: site.data, countries: countries.data, destinations: destinations.data };
  },
  ['uv-content'],
  { tags: [CONTENT_TAG], revalidate: 600 }
);

export const getContent = cache(async () => {
  const db = await loadAll();
  const site = { ...siteDefaults } as Site;
  for (const row of db?.site || []) {
    if (row.key in site) (site as Record<string, unknown>)[row.key] = merge((siteDefaults as Record<string, unknown>)[row.key], row.data);
  }
  const countryRows = db?.countries?.length ? db.countries : countryDefaults;
  const countries = countryRows.map((r) => {
    const base = countryDefaults.find((d) => d.code === r.code)?.data || countryDefaults[0].data;
    return { ...merge(base, r.data), code: r.code as CountryCode } as Country;
  });
  const destRows = (db?.destinations?.length ? db.destinations : destinationDefaults) as Destination[];
  const destinations = destRows.map((r) => {
    const base = destinationDefaults.find((d) => d.slug === r.slug)?.data || destinationDefaults[0].data;
    return { ...r, data: merge(base, r.data) as DestinationData };
  });
  return { site, countries, destinations };
});

/** The visitor's market, set by middleware from their location. */
export async function getMarket(): Promise<CountryCode> {
  const h = await headers();
  const c = h.get(COUNTRY_HEADER);
  return isCode(c) ? c : 'INTL';
}

export async function getPreview() {
  return (await headers()).get(PREVIEW_HEADER);
}

export async function getPageData() {
  const [{ site, countries, destinations }, market, preview] = await Promise.all([getContent(), getMarket(), getPreview()]);
  const country = countries.find((c) => c.code === market) || countries.find((c) => c.code === 'INTL') || countries[0];
  return { site, country, countries, destinations: destinations.filter((d) => d.published), preview };
}

export function feeFor(dest: DestinationData, country: Country) {
  const f = dest.fees?.[country.code];
  return { fee: f?.fee || country.fee, note: f?.note || country.feeNote };
}

export function whatsappLink(number: string) {
  const digits = number.replace(/[^0-9]/g, '');
  return digits.length > 6 ? `https://wa.me/${digits}` : '#talk';
}
