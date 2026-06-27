
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profiles TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.video_submissions TO authenticated;
GRANT SELECT ON public.video_submissions TO anon;
GRANT ALL ON public.video_submissions TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_stream_requests TO authenticated;
GRANT SELECT ON public.live_stream_requests TO anon;
GRANT ALL ON public.live_stream_requests TO service_role;
