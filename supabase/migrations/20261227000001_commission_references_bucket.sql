-- ============================================================================
-- Migration: Dedicated commission-references storage bucket
-- Reference photos are uploaded server-side by POST /api/commission using the
-- service role key (after Turnstile, size, MIME, and magic-byte validation).
-- No anonymous storage policy is created; the `images` bucket stays admin-only.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'commission-references',
  'commission-references',
  true,
  4194304, -- 4 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 4194304,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Admins can manage commission-references" ON storage.objects;
CREATE POLICY "Admins can manage commission-references" ON storage.objects
  FOR ALL
  USING (bucket_id = 'commission-references' AND public.is_admin())
  WITH CHECK (bucket_id = 'commission-references' AND public.is_admin());
