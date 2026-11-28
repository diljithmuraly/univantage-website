# Summer Abroad by Univantage — website

Next.js (App Router) website with a built-in content editor, using **Supabase** for the database, sign-in and media, and **Vercel** for hosting.

- **Public site:** homepage, one page per destination, Our story, Care & safety.
- **One country per visitor:** there is no country picker. Vercel tells the site where each visitor is browsing from (`x-vercel-ip-country`): India, the UAE, Nepal, Sri Lanka and Bhutan each see their own fee, currency, cohorts, departure cities, documents, payment options, WhatsApp number and time zone. Visitors from anywhere else see the **International (USD)** version.
- **Forms:** enquiry, free counselling call booking and info-session sign-up are saved to Supabase and appear in the editor under **Enquiries**, with the visitor's country attached.
- **Editor at `/admin`:** every text, photo and film on the site, destinations (add, hide, reorder), countries (fees, dates, cities, payment text, numbers), enquiries inbox with CSV export, media library, and a staff-only "see the site as another country" preview. Every save keeps the previous version in `content_history`.

## 1. Supabase (about 10 minutes)

1. Create a project at [supabase.com](https://supabase.com) (region: Mumbai or Frankfurt are closest to the UAE and India).
2. **SQL Editor → New query**: paste `supabase/schema.sql`, Run. Then paste `supabase/seed.sql`, Run.
3. Add editors (same SQL editor):
   ```sql
   insert into public.admins (email, name) values ('you@univantage.ae', 'Your name');
   ```
4. **Authentication → Users → Add user → Send invitation** for each editor email. The email link opens a page where they choose their password. Anyone can also use **Set or reset my password** on the sign-in page.
5. **Authentication → Sign In / Providers**: turn off "Allow new users to sign up", so only invited people can sign in.
6. **Authentication → URL Configuration**: set *Site URL* to your live address (your `…vercel.app` address until the domain is connected, then `https://www.univantage.ae`) and add `https://YOUR-ADDRESS/admin/auth/callback` and `https://YOUR-ADDRESS/admin/login` to *Redirect URLs*.
7. **Project Settings → API**: copy the *Project URL* and the *anon public* key for step 2.

## 2. Vercel (about 5 minutes)

> Shortcut: on Vercel's "New Project" screen, **Add** the Supabase integration. It creates the Supabase project and fills in the Supabase URL and key for you (either `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` works). You then only add `PREVIEW_SECRET` and `NEXT_PUBLIC_SITE_URL`, and still run the two SQL files in Supabase.


1. Push this folder to a GitHub repository, then in [vercel.com](https://vercel.com) **Add New → Project** and import it. Framework: Next.js (detected automatically).
2. **Environment variables** (see `.env.example`):
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public key |
   | `PREVIEW_SECRET` | any long random string |
   | `NEXT_PUBLIC_SITE_URL` | `https://www.univantage.ae` |
3. Deploy. Then **Settings → Domains** to connect `univantage.ae` / `www.univantage.ae`.

> Country detection only works on Vercel (it adds the location header). Locally, set `DEV_COUNTRY=IN` (or AE, NP, LK, BT, INTL) in `.env.local`.

## 3. Using the editor

- Go to `/admin`, sign in, and pick a page from the left.
- In text fields, **a new line is a line break** and ***asterisks*** around words show them in **gold**, e.g. `A summer\n*beyond*\nordinary.`
- Images and films upload straight from each field. University and school logos can be any colour; they are shown in monochrome automatically.
- **Save changes** publishes immediately.
- **Countries, fees & dates** controls what each country sees. A destination can also have its own fee per country (Destinations → a destination → "Fee for this destination, per country").
- **See the site as another country** (Dashboard) lets staff check each version; visitors cannot do this.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run dev                  # http://localhost:3000
```

The site also runs without Supabase (it falls back to the built-in content in `content/defaults/`), which is handy for design work. After changing those defaults, run `node scripts/make-seed.mjs` to regenerate `supabase/seed.sql`.

## Structure

```
app/(site)/            public pages
app/admin/             editor (sign-in, pages, destinations, countries, enquiries, media)
app/api/enquiry/       saves form submissions
components/            page sections, dialogs, editor
content/defaults/      starting content (also used to build seed.sql)
lib/country.ts         market detection and staff preview
lib/content.ts         loads content from Supabase (cached; refreshed on save)
lib/schemas.ts         defines every editable field
middleware.ts          sets the visitor's market, protects /admin
supabase/              schema.sql and seed.sql
public/media/          starting photos, films and logos
```

## Next phase

Parent, student and school accounts (documents, online signing, instalments, cohort tracking) and payments (Razorpay for INR, CCAvenue for AED, payment links for USD) build on this same Supabase project.
