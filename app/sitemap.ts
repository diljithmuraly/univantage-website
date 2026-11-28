import type { MetadataRoute } from 'next';
import { getContent } from '@/lib/content';
import { SITE_URL } from '@/lib/site-url';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { destinations } = await getContent();
  const now = new Date();
  const pages = ['', '/our-story', '/care-and-safety', '/find-your-program', '/gallery', '/partner-schools'];
  return [
    ...pages.map((p) => ({ url: SITE_URL + p, lastModified: now, changeFrequency: 'weekly' as const, priority: p ? 0.7 : 1 })),
    ...destinations.filter((d) => d.published !== false).map((d) => ({ url: `${SITE_URL}/destinations/${d.slug}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 }))
  ];
}
