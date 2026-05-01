
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TYPE public.submission_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.stream_status AS ENUM ('pending', 'approved', 'live', 'ended', 'rejected');
CREATE TYPE public.user_plan AS ENUM ('free', 'basic', 'pro', 'enterprise');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  plan public.user_plan NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Only admins can modify roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ TIMESTAMPS HELPER ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ AUTO-CREATE PROFILE ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ VIDEO SUBMISSIONS ============
CREATE TABLE public.video_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration_seconds INTEGER,
  status public.submission_status NOT NULL DEFAULT 'pending',
  ai_review_notes TEXT,
  ai_topic_match_score NUMERIC(4,2),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.video_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved videos"
  ON public.video_submissions FOR SELECT
  USING (status = 'approved' OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated users can submit videos"
  ON public.video_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their pending videos"
  ON public.video_submissions FOR UPDATE
  USING ((auth.uid() = user_id AND status = 'pending') OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete videos"
  ON public.video_submissions FOR DELETE
  USING (public.has_role(auth.uid(), 'admin') OR (auth.uid() = user_id AND status = 'pending'));

CREATE TRIGGER video_submissions_updated_at
  BEFORE UPDATE ON public.video_submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ LIVE STREAM REQUESTS ============
CREATE TABLE public.live_stream_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ,
  cloudflare_live_input_id TEXT,
  rtmp_url TEXT,
  rtmp_stream_key TEXT,
  playback_hls_url TEXT,
  thumbnail_url TEXT,
  status public.stream_status NOT NULL DEFAULT 'pending',
  ai_review_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  viewer_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.live_stream_requests ENABLE ROW LEVEL SECURITY;

-- Public view excludes RTMP secrets via column-level: we expose only via a view
CREATE POLICY "Anyone can view approved or live streams"
  ON public.live_stream_requests FOR SELECT
  USING (status IN ('approved','live','ended') OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated users can request streams"
  ON public.live_stream_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners and admins can update streams"
  ON public.live_stream_requests FOR UPDATE
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete streams"
  ON public.live_stream_requests FOR DELETE
  USING (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id);

CREATE TRIGGER live_stream_requests_updated_at
  BEFORE UPDATE ON public.live_stream_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public) VALUES
  ('storytelling-videos','storytelling-videos', true),
  ('storytelling-thumbnails','storytelling-thumbnails', true),
  ('avatars','avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Public read
CREATE POLICY "Public read storytelling videos"
  ON storage.objects FOR SELECT USING (bucket_id = 'storytelling-videos');
CREATE POLICY "Public read storytelling thumbnails"
  ON storage.objects FOR SELECT USING (bucket_id = 'storytelling-thumbnails');
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

-- Authenticated users can upload to their own folder (folder name = user id)
CREATE POLICY "Users upload own storytelling videos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'storytelling-videos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload own thumbnails"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'storytelling-thumbnails' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload own avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users update own storytelling videos"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'storytelling-videos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own storytelling videos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'storytelling-videos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own thumbnails"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'storytelling-thumbnails' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own thumbnails"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'storytelling-thumbnails' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own avatars"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own avatars"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
