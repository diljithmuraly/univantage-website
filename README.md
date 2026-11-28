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
app/admin/             editor (pages, destinations, countries, enquiries, media, cohorts, bookings, schools)
app/account/           family, student and school accounts
app/api/pay/           Razorpay and CCAvenue payment endpoints
app/api/enquiry/       saves form submissions
components/            page sections, dialogs, editor
content/defaults/      starting content (also used to build seed.sql)
lib/country.ts         market detection and staff preview
lib/content.ts         loads content from Supabase (cached; refreshed on save)
lib/schemas.ts         defines every editable field
middleware.ts          sets the visitor's market, protects /admin
supabase/              schema.sql, seed.sql and phase2.sql
public/media/          starting photos, films and logos
```

## Phase 2: family, student and school accounts

**What it adds**
- `/account`: sign up and sign in for parents, students and schools (link in the site header).
- **Parents:**
  - add children (with an optional school code);
  - book an open cohort for their country;
  - pay each instalment;
  - upload passport, photo and the country document to private storage;
  - sign the consent letter, allergy declaration and medical form online, with a signed PDF recording the time, IP and a SHA-256 fingerprint;
  - read updates and use the packing list.
- **Students** with the email their parent added see their own trip, read-only.
- **Schools** register online and are approved by staff. They then get:
  - a school code and invite link;
  - a progress tracker (payment, documents and forms counts only, never files or medical answers);
  - the private free-teacher counter (1 per N students, set in the editor);
  - a message box that reaches every linked family.
- **Editor:**
  - Cohorts & booking (dates, places, fee, payment schedule);
  - Bookings (verify documents, read signed forms, record payments, set payment links, visa status, notes, message the family);
  - Schools (approve, decline or suspend);
  - message a whole cohort;
  - edit the wording of the booking terms, consent letter, health forms and packing list.

**Setup**
1. Supabase SQL Editor: run `supabase/phase2.sql`. Also re-run `supabase/seed.sql`; it only adds what is missing (the new account wording).
2. Supabase → Authentication → Sign In / Providers: turn **Allow new users to sign up** back on, so families and schools can register. Editor access still depends only on the `admins` table. Keep **Confirm email** on.
3. Supabase → Authentication → URL Configuration → Redirect URLs: add `https://YOUR-ADDRESS/account/auth/callback`.
4. Vercel environment variables: `SUPABASE_SERVICE_ROLE_KEY`. The Supabase integration usually adds it already; it is needed for signed forms and payment confirmations, and is never sent to browsers.
5. In the editor: **Countries → bank transfer details** for each country, then **Cohorts & booking → New cohort** with status *Open* to let families book.

**Payments.** Each currency uses its own gateway once keys are added. Until then families see bank-transfer details (and a payment link, if staff add one to that payment), and staff mark payments received in the editor.

| Currency | Gateway | Environment variables | Set up at the gateway |
|---|---|---|---|
| INR | Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Webhook URL `https://YOUR-ADDRESS/api/pay/razorpay/webhook`, events `payment.captured` and `order.paid` |
| AED | CCAvenue UAE | `CCAVENUE_MERCHANT_ID`, `CCAVENUE_ACCESS_CODE`, `CCAVENUE_WORKING_KEY` (optional `CCAVENUE_URL`) | Register `https://YOUR-ADDRESS` as the website; redirect/cancel URL `https://YOUR-ADDRESS/api/pay/ccavenue/response` |
| USD | Payment link or bank transfer | none | Staff paste a link per payment in Bookings, or record transfers |

A booking becomes **confirmed** automatically when its first payment is received. Payment confirmations are checked with the gateway's signature, and the amount must match.

**Not included yet:** automatic emails or WhatsApp messages when updates are posted (updates appear in accounts), and Nepal/Sri Lanka/Bhutan card payments (USD gateway to be chosen).

## Phase 3: notifications, reminders, finder, ad pages, gallery, SEO, Stripe, staff roles

**1. Database.** In Supabase → SQL Editor run `supabase/phase3.sql`, then `supabase/seed.sql` again (it only adds what is missing). Existing staff become *owners*.

**2. Staff roles** (Editor → Staff & access, owners only):

| Role | Can use |
|---|---|
| Owner | Everything, including adding/removing staff |
| Editor | Website pages, destinations, countries & fees, media |
| Enquiries | Enquiries and the CSV export |
| Operations | Bookings, cohorts, schools, payments, documents, enquiries |

Adding someone sends them an invite email (needs `SUPABASE_SERVICE_ROLE_KEY`); otherwise they use “Forgot password” on `/admin/login`.

**3. Email (Resend).** Create a Resend account, verify `univantage.ae`, then set `RESEND_API_KEY`, `EMAIL_FROM`, and optionally `EMAIL_REPLY_TO` and `STAFF_ALERT_EMAIL` (or set the alert email in Editor → Menu, footer & forms).

**4. WhatsApp (Meta Cloud API).** In Meta Business → WhatsApp, create a *utility* template (e.g. `uv_update`) with body text containing `{{1}}` (name) and `{{2}}` (message). Once approved, set `WHATSAPP_TOKEN` (permanent system-user token), `WHATSAPP_PHONE_ID`, `WHATSAPP_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG`.

Messages are sent for: school approved, place booked, payment received, document needs re-upload, school/staff updates, payment reminders (7 days before, on the day, weekly while overdue), paperwork reminder 45 days before departure, and enquiry auto-reply + staff alert. Each is logged under Staff & access, and never sent twice.

**5. Reminders.** `vercel.json` runs `/api/cron/reminders` daily at 05:00 UTC. Set `CRON_SECRET` in Vercel (Vercel sends it automatically).

**6. Stripe (USD).** Set `STRIPE_SECRET_KEY`. In Stripe → Developers → Webhooks add `https://<your-domain>/api/pay/stripe/webhook` with event `checkout.session.completed`, and copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

**7. Analytics & search.** `NEXT_PUBLIC_GA_ID` (G-…), `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` (Search Console “HTML tag” code). Submit `https://<your-domain>/sitemap.xml` in Search Console. Enquiries are tracked as a `generate_lead` / `Lead` conversion.

**8. Ad landing pages.** `/go/<destination-slug>` (e.g. `/go/singapore?utm_source=meta&utm_campaign=summer27`) — a focused page with an inline form, hidden from search. UTM tags are saved with each enquiry and in the CSV.

**9. New pages.** `/find-your-program` (one-minute quiz; tune each destination's *Finder keywords* in the editor), `/gallery` (photos + YouTube films, edit under Gallery & videos), `/partner-schools`, and faculty on each destination page. Instagram/YouTube links go in Menu, footer & forms → Social.
