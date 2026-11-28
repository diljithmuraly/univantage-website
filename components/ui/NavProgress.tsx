'use client';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** A thin bar at the top of the screen whenever a page is loading, so people know a click registered. */
function Bar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [on, setOn] = useState(false);

  useEffect(() => { setOn(false); }, [pathname, search]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      setOn(true);
    };
    const submit = () => setOn(true);
    const done = () => setOn(false);
    document.addEventListener('click', click, true);
    document.addEventListener('submit', submit, true);
    window.addEventListener('uv:done', done);
    return () => { document.removeEventListener('click', click, true); document.removeEventListener('submit', submit, true); window.removeEventListener('uv:done', done); };
  }, []);

  // Server actions refresh the page without changing the address; stop after a sensible time either way.
  useEffect(() => { if (!on) return; const t = setTimeout(() => setOn(false), 12000); return () => clearTimeout(t); }, [on]);

  return <div className={`nav-progress${on ? ' on' : ''}`} role="progressbar" aria-hidden={!on} aria-label="Loading" />;
}

export default function NavProgress() {
  return <Suspense fallback={null}><Bar /></Suspense>;
}
