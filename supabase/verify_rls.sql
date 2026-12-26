-- ============================================================================
-- RLS Lockdown Verifier
-- Run this in the Supabase SQL Editor after applying migrations.
--
-- EXPECTED RESULT: 0 rows.
-- Any row returned is a table with RLS disabled or a policy that still lets
-- non-admins (public / anon / authenticated) write admin-managed content.
-- ============================================================================

-- 1. Core tables with Row Level Security disabled
SELECT
  t.schemaname,
  t.tablename,
  NULL::text AS policyname,
  'TABLE' AS cmd,
  NULL::name[] AS roles,
  'RLS is disabled on this table' AS issue,
  NULL::text AS qual,
  NULL::text AS with_check
FROM pg_tables t
WHERE t.schemaname = 'public'
  AND t.tablename IN (
    'admins',
    'products',
    'images',
    'blogs',
    'tutorials',
    'about_page',
    'achievements',
    'policies',
    'testimonials',
    'contact_messages',
    'newsletter_subscribers',
    'commissions',
    'orders',
    'order_items'
  )
  AND t.rowsecurity = false

UNION ALL

-- 2. Admin-only write policies (and UPDATE/DELETE/ALL on visitor-insert tables)
--    that allow non-admins. A policy is safe only if it requires is_admin(), or is strictly
--    service_role-only: 'service_role OR authenticated' is NOT safe.
SELECT
  p.schemaname,
  p.tablename,
  p.policyname,
  p.cmd,
  p.roles,
  'Write policy does not restrict to admin' AS issue,
  p.qual,
  p.with_check
FROM pg_policies p
WHERE p.permissive = 'PERMISSIVE'
  AND p.roles && ARRAY['public', 'anon', 'authenticated']::name[]
  AND (
    (
      p.schemaname = 'public'
      AND p.tablename IN (
        'admins',
        'products',
        'images',
        'blogs',
        'tutorials',
        'about_page',
        'achievements',
        'policies'
      )
      AND p.cmd IN ('ALL', 'INSERT', 'UPDATE', 'DELETE')
    )
    OR (
      p.schemaname = 'public'
      AND p.tablename IN (
        'testimonials',
        'contact_messages',
        'newsletter_subscribers',
        'commissions',
        'orders',
        'order_items'
      )
      AND p.cmd IN ('ALL', 'UPDATE', 'DELETE')
    )
    OR (
      p.schemaname = 'storage'
      AND p.tablename = 'objects'
      AND p.cmd IN ('ALL', 'INSERT', 'UPDATE', 'DELETE')
    )
  )
  AND NOT (
    -- For INSERT, with_check must restrict to admin
    (p.cmd = 'INSERT' AND (coalesce(p.with_check, '') ~* 'is_admin\s*\(' OR (coalesce(p.with_check, '') ~* 'service_role' AND coalesce(p.with_check, '') !~* '(authenticated|anon)')))
    -- For DELETE, qual must restrict to admin
    OR (p.cmd = 'DELETE' AND (coalesce(p.qual, '') ~* 'is_admin\s*\(' OR (coalesce(p.qual, '') ~* 'service_role' AND coalesce(p.qual, '') !~* '(authenticated|anon)')))
    -- For UPDATE / ALL, qual must restrict to admin AND with_check (if present) must restrict to admin
    OR (
      p.cmd IN ('UPDATE', 'ALL')
      AND (coalesce(p.qual, '') ~* 'is_admin\s*\(' OR (coalesce(p.qual, '') ~* 'service_role' AND coalesce(p.qual, '') !~* '(authenticated|anon)'))
      AND (p.with_check IS NULL OR (p.with_check ~* 'is_admin\s*\(' OR (p.with_check ~* 'service_role' AND p.with_check !~* '(authenticated|anon)')))
    )
  )

UNION ALL

-- 3. Unconstrained visitor INSERT policies (WITH CHECK is missing or literal true)
SELECT
  p.schemaname,
  p.tablename,
  p.policyname,
  p.cmd,
  p.roles,
  'Visitor INSERT policy is unconstrained (with check true/null)' AS issue,
  p.qual,
  p.with_check
FROM pg_policies p
WHERE p.permissive = 'PERMISSIVE'
  AND p.schemaname = 'public'
  AND p.tablename IN (
    'testimonials',
    'contact_messages',
    'newsletter_subscribers',
    'commissions'
  )
  AND p.cmd = 'INSERT'
  AND p.roles && ARRAY['public', 'anon', 'authenticated']::name[]
  AND (
    p.with_check IS NULL
    OR btrim(lower(p.with_check)) IN ('true', '(true)')
  )

UNION ALL

-- 4. Legacy is_admin() check warning: flag if public.is_admin() still matches email
SELECT
  n.nspname AS schemaname,
  pr.proname AS tablename,
  NULL::text AS policyname,
  'FUNCTION' AS cmd,
  NULL::name[] AS roles,
  'is_admin() still matches on email instead of app_metadata role / admin user id' AS issue,
  pg_get_functiondef(pr.oid) AS qual,
  NULL::text AS with_check
FROM pg_proc pr
JOIN pg_namespace n ON n.oid = pr.pronamespace
WHERE n.nspname = 'public'
  AND pr.proname = 'is_admin'
  AND pg_get_functiondef(pr.oid) ~* 'email'

UNION ALL

-- 5. Direct visitor INSERT policies must be removed (use server-side API routes instead)
SELECT
  p.schemaname,
  p.tablename,
  p.policyname,
  p.cmd,
  p.roles,
  'Direct visitor inserts must be disabled (use the API routes)' AS issue,
  p.qual,
  p.with_check
FROM pg_policies p
WHERE p.permissive = 'PERMISSIVE'
  AND p.schemaname = 'public'
  AND p.tablename IN (
    'contact_messages',
    'newsletter_subscribers',
    'testimonials',
    'commissions'
  )
  AND p.cmd = 'INSERT'
  AND p.roles && ARRAY['public', 'anon', 'authenticated']::name[]

ORDER BY schemaname, tablename, policyname;
