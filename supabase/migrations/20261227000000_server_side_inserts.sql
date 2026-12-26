-- ============================================================================
-- Migration: Disable direct anonymous/authenticated visitor inserts
-- All visitor submissions now go through server-side Next.js API routes
-- (/api/contact, /api/newsletter, /api/testimonials, /api/commission) which
-- verify Cloudflare Turnstile, validate inputs, and insert via service_role.
-- Admin policies and public SELECT policies remain untouched.
-- ============================================================================

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'contact_messages',
        'newsletter_subscribers',
        'testimonials',
        'commissions'
      )
      AND cmd = 'INSERT'
      AND roles && ARRAY['public', 'anon', 'authenticated']::name[]
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      pol.policyname,
      pol.schemaname,
      pol.tablename
    );
  END LOOP;
END $$;
