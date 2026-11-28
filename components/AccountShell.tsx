import Link from 'next/link';
import type { ReactNode } from 'react';
import { Lockup } from './Shell';
import { getPageData, whatsappLink } from '@/lib/content';
import { accountSignOut } from '@/app/account/actions';

export default async function AccountShell({ children, signedIn = true, school = false }: { children: ReactNode; signedIn?: boolean; school?: boolean }) {
  const { country, site } = await getPageData();
  const wa = whatsappLink(country.whatsapp);
  return (
    <div className="acc">
      <header className="acc-head">
        <Lockup dark />
        <nav aria-label="Account">
          <Link href="/">Summer Abroad</Link>
          {signedIn ? (
            <>
              <Link href="/account">{school ? 'School account' : 'My account'}</Link>
              <form action={accountSignOut}><button type="submit">Sign out</button></form>
            </>
          ) : (
            <>
              <Link href="/account/login">Sign in</Link>
              <Link href="/account/register" className="round" style={{ borderColor: 'var(--bronze)' }}>Create an account</Link>
            </>
          )}
        </nav>
      </header>
      <main className="acc-main">{children}</main>
      <footer className="site-footer">
        <span>{site.global.address}</span>
        <span>{country.email} · WhatsApp <a href={wa}>{country.whatsapp}</a></span>
      </footer>
    </div>
  );
}
