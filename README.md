# Artworks by Smartist

Portfolio website and content admin panel for fine pencil artist Smartist, built with Next.js 16 (App Router, TypeScript, Tailwind CSS), Supabase (Postgres, Auth, Storage), EmailJS, and optional Cloudflare Turnstile spam protection.

## Features

- **Public pages:** Home, Gallery, Blog (with dynamic detail pages), About (including Achievements), Tutorials, Artist Spotlights, Contact, FAQ, Commission Request, Privacy Policy, and Terms of Service.
- **Admin dashboard (`/8392-admin`):** Manage artworks, blogs, tutorials, about page content, achievements, legal policies, testimonials, contact messages, newsletter subscribers, and commission requests (with invoice PDF generation).
- **Security:** Admin access requires `user.app_metadata.role === "admin"` (enforced in `src/proxy.ts` and Postgres RLS via `public.is_admin()`). No email-based admin checks or public sign-ups.

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` — **required**, server-only service role key used by the form API routes (`src/app/api/*`); never expose to the browser or prefix with `NEXT_PUBLIC_`
- `NEXT_PUBLIC_SITE_URL` — canonical public site URL (used in metadata and sitemap)
- `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` — EmailJS credentials for the contact form
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile keys (**required in production**, otherwise public form API routes return HTTP `503`; skipped with a console warning in development)

Never commit `.env.local` or real keys.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm start
```

Type-check and lint:

```bash
npx tsc --noEmit
npx eslint src
```

## Database Migrations & RLS Verification

1. Apply migrations in `supabase/migrations/` in timestamp order (via `supabase db push` or the Supabase SQL Editor).
2. In the Supabase dashboard, turn **off** public user sign-ups (**Authentication → Sign In / Providers**).
3. Run `supabase/verify_rls.sql` in the Supabase SQL Editor. **Expected result: zero rows.** Any returned row indicates a table with RLS disabled or a policy that still allows non-admins to write admin-managed content.

## Creating the Admin User

Use `create_admin.mjs` with environment variables only (passwords must be at least 12 characters). This creates the account with `app_metadata: { role: "admin" }`, which visitors cannot modify:

```bash
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node create_admin.mjs
```

If an admin user already exists, grant the role in the Supabase SQL Editor and then sign out and back in:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'YOUR_ADMIN_EMAIL';
```
