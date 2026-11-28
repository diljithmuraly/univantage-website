import type { Metadata } from 'next';
import '@fontsource/italiana/400.css';
import '@fontsource-variable/dm-sans/index.css';
import './globals.css';
import NavProgress from '@/components/ui/NavProgress';
import Analytics from '@/components/Analytics';
import { Suspense } from 'react';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.univantage.ae'),
  title: 'Summer Abroad by Univantage',
  description: 'Ten-day university summer programs abroad for Grades 9–12.',
  openGraph: {
    type: 'website',
    siteName: 'Summer Abroad by Univantage',
    images: [{ url: '/media/landmarks-poster.jpg', width: 1600, height: 900, alt: 'Summer Abroad by Univantage' }]
  },
  twitter: { card: 'summary_large_image' },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><NavProgress />{children}<Suspense fallback={null}><Analytics /></Suspense></body>
    </html>
  );
}
