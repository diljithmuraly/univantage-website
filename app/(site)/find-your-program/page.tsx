import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import Finder from '@/components/Finder';
import { getPageData } from '@/lib/content';

export const metadata: Metadata = { title: 'Find your program in one minute | Summer Abroad by Univantage', description: 'Answer four quick questions and see which summer abroad program fits your interests best.' };

export default async function FindYourProgram() {
  const { site, country, destinations } = await getPageData();
  return (
    <Shell site={site} country={country} destinations={destinations} solidHeader>
      <section className="sec" style={{ paddingTop: 80, minHeight: '70vh' }}>
        <p className="eyebrow">FIND YOUR PROGRAM · 1 MINUTE</p>
        <h1 className="serif h2" style={{ marginBottom: 60, maxWidth: 900 }}>Not sure where to go?<br /><em>Let’s find out.</em></h1>
        <Finder destinations={destinations.map((d) => ({ slug: d.slug, name: d.data.name, subject: d.data.subject, tagline: d.data.tagline, image: d.data.cardImage, tags: (d.data as { tags?: string[] }).tags || [], university: d.data.university }))} />
      </section>
    </Shell>
  );
}
