import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { COUNTRY_HEADER, PREVIEW_COOKIE, PREVIEW_HEADER, previewSecret, readPreview, toMarket, isCode } from '@/lib/country';

export async function middleware(req: NextRequest) {
  // 1. Work out the visitor's market. There is no country picker on the site:
  //    Vercel tells us where the request comes from; staff can preview other markets
  //    with a signed cookie set from the editor.
  const preview = await readPreview(req.cookies.get(PREVIEW_COOKIE)?.value, previewSecret());
  const geo = req.headers.get('x-vercel-ip-country');
  const dev = isCode(process.env.DEV_COUNTRY) ? process.env.DEV_COUNTRY : 'INTL';
  const market = preview || (geo ? toMarket(geo) : dev);

  const headers = new Headers(req.headers);
  headers.set(COUNTRY_HEADER, market);
  if (preview) headers.set(PREVIEW_HEADER, preview); else headers.delete(PREVIEW_HEADER);
  let res = NextResponse.next({ request: { headers } });

  // 2. Keep Supabase sessions fresh; /admin and /account need a signed-in user.
  const path = req.nextUrl.pathname;
  const area = path.startsWith('/admin') ? 'admin' : path.startsWith('/account') ? 'account' : null;
  if (area && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)!, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: { headers } });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        }
      }
    });
    const { data } = await supabase.auth.getUser();
    const open = ['/login', '/register', '/auth', '/password'].some((p) => path.startsWith(`/${area}${p}`));
    if (!data.user && !open) {
      const url = req.nextUrl.clone();
      url.pathname = `/${area}/login`;
      url.search = '';
      return NextResponse.redirect(url);
    }
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|media/|favicon.ico|robots.txt|sitemap.xml).*)']
};
