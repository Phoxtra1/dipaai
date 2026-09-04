DROP TABLE IF EXISTS public.video_submissions CASCADE;
DROP TABLE IF EXISTS public.live_stream_requests CASCADE;
DROP TYPE IF EXISTS public.submission_status;
DROP TYPE IF EXISTS public.stream_status;

DROP POLICY IF EXISTS "Public read storytelling videos" ON storage.objects;
DROP POLICY IF EXISTS "Public read storytelling thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own storytelling videos" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own storytelling thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Users update own storytelling videos" ON storage.objects;
DROP POLICY IF EXISTS "Users update own storytelling thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own storytelling videos" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own storytelling thumbnails" ON storage.objects;