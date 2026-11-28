import Link from 'next/link';
import { requireAdmin, signOut } from '../actions';
import { SITE_SCHEMAS } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

export default async function Panel({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = await requireAdmin();
  return (
    <div className="admin">
      <aside className="admin-side">
        <img src="/media/logo-white.png" alt="Univantage" />
        <span className="tag">WEBSITE EDITOR</span>
        <Link href="/admin">Dashboard</Link>
        <Link href="/admin/enquiries">Enquiries</Link>
        <span className="sep">FAMILIES &amp; SCHOOLS</span>
        <Link href="/admin/bookings">Bookings</Link>
        <Link href="/admin/cohorts">Cohorts &amp; booking</Link>
        <Link href="/admin/schools">Schools</Link>
        <span className="sep">PAGES</span>
        {Object.entries(SITE_SCHEMAS).map(([k, s]) => <Link key={k} href={`/admin/pages/${k}`}>{s.title}</Link>)}
        <span className="sep">PROGRAMS</span>
        <Link href="/admin/destinations">Destinations</Link>
        <Link href="/admin/countries">Countries, fees &amp; dates</Link>
        <Link href="/admin/media">Media library</Link>
        <span className="sep">{user.email}</span>
        <a href="/" target="_blank" rel="noopener">Open website ↗</a>
        <form action={signOut}><button className="navlink" type="submit">Sign out</button></form>
      </aside>
      <main className="admin-main">
        {isAdmin ? children : (
          <div className="a-note">
            You are signed in as <b>{user.email}</b>, but this account is not an editor yet. An administrator needs to add your email to the
            <code> admins </code> table in Supabase.
          </div>
        )}
      </main>
    </div>
  );
}
