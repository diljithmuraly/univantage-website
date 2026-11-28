import type { Metadata } from 'next';
import '@fontsource/mrs-saint-delafield/400.css';
import './account.css';

export const metadata: Metadata = { title: 'Your account · Summer Abroad by Univantage', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default function AccountRoot({ children }: { children: React.ReactNode }) {
  return children;
}
