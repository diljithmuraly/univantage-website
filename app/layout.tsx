import type { Metadata } from 'next';
import '@fontsource/italiana/400.css';
import '@fontsource-variable/dm-sans/index.css';
import './globals.css';
import NavProgress from '@/components/ui/NavProgress';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.univantage.ae'),
  title: 'Summer Abroad by Univantage',
  description: 'Ten-day university summer programs abroad for Grades 9–12.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><NavProgress />{children}</body>
    </html>
  );
}
