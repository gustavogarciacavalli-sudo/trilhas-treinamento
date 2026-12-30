-- ============================================================================
-- MIGRATION 0004: MINIATURA NOS CURSOS (MODULES) E BUCKET DE IMAGENS NO STORAGE
-- ============================================================================

ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS thumbnail_url text;

-- Bucket público para capas de trilhas e cursos (upload restrito a admins)
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-media', 'course-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "course_media_public_read" ON storage.objects;
CREATE POLICY "course_media_public_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'course-media');

DROP POLICY IF EXISTS "course_media_admin_insert" ON storage.objects;
CREATE POLICY "course_media_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'course-media' AND public.is_admin());

DROP POLICY IF EXISTS "course_media_admin_update" ON storage.objects;
CREATE POLICY "course_media_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'course-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'course-media' AND public.is_admin());

DROP POLICY IF EXISTS "course_media_admin_delete" ON storage.objects;
CREATE POLICY "course_media_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'course-media' AND public.is_admin());
