import SideLink from '@/components/admin/SideLink';
import { requireAdmin, signOut } from '../actions';
import { SITE_SCHEMAS } from '@/lib/schemas';
import { canUse } from '@/lib/roles';

export const dynamic = 'force-dynamic';

export default async function Panel({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, role } = await requireAdmin();
  const can = (a: Parameters<typeof canUse>[1]) => canUse(role, a);
  return (
    <div className="admin">
      <aside className="admin-side">
        <img src="/media/logo-white.png" alt="Univantage" />
        <span className="tag">WEBSITE EDITOR</span>
        <SideLink href="/admin">Dashboard</SideLink>
        {can('enquiries') && <SideLink href="/admin/enquiries">Enquiries</SideLink>}
        {can('operations') && <>
          <span className="sep">FAMILIES &amp; SCHOOLS</span>
          <SideLink href="/admin/bookings">Bookings</SideLink>
          <SideLink href="/admin/cohorts">Cohorts &amp; booking</SideLink>
          <SideLink href="/admin/schools">Schools</SideLink>
        </>}
        {can('content') && <>
          <span className="sep">PAGES</span>
          {Object.entries(SITE_SCHEMAS).map(([k, s]) => <SideLink key={k} href={`/admin/pages/${k}`}>{s.title}</SideLink>)}
          <span className="sep">PROGRAMS</span>
          <SideLink href="/admin/destinations">Destinations</SideLink>
          <SideLink href="/admin/countries">Countries, fees &amp; dates</SideLink>
          <SideLink href="/admin/media">Media library</SideLink>
        </>}
        {can('staff') && <><span className="sep">TEAM</span><SideLink href="/admin/staff">Staff &amp; access</SideLink></>}
        <span className="sep">{user.email}{role && role !== 'owner' ? ` · ${role}` : ''}</span>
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
