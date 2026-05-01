
-- Revoke broad public read on storage.objects (still allow direct file access via signed/public URLs)
DROP POLICY IF EXISTS "Public read storytelling videos" ON storage.objects;
DROP POLICY IF EXISTS "Public read storytelling thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;

-- Replace with policies that allow SELECT but not LIST (LIST is denied unless folder matches user)
-- For public buckets, files are directly accessible via the public URL even without a SELECT policy on storage.objects.
-- We add an authenticated-only listing policy so the public can't enumerate files.
CREATE POLICY "Authenticated users can list their own video uploads"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'storytelling-videos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Authenticated users can list their own thumbnails"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'storytelling-thumbnails' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Authenticated users can list their own avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Lock down SECURITY DEFINER helper functions from being called via the API
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, public;
