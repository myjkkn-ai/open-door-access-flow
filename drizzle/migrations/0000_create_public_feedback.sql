CREATE TABLE public.feedback_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rating smallint,
  message text NOT NULL,
  media_paths text[] NOT NULL DEFAULT ARRAY[]::text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  is_public boolean NOT NULL DEFAULT true,
  CONSTRAINT feedback_submissions_rating_range CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  CONSTRAINT feedback_submissions_message_length CHECK (char_length(btrim(message)) BETWEEN 3 AND 1500),
  CONSTRAINT feedback_submissions_media_limit CHECK (cardinality(media_paths) <= 2)
);
ALTER TABLE public.feedback_submissions ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.feedback_submissions TO anon, authenticated;
GRANT INSERT, SELECT ON public.feedback_submissions TO service_role;
CREATE POLICY "Public can read published feedback"
  ON public.feedback_submissions
  FOR SELECT
  TO anon, authenticated
  USING (is_public = true);
CREATE POLICY "Public feedback media can be viewed"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'public-feedback');
CREATE POLICY "Public can upload feedback media"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'public-feedback' AND (storage.foldername(name))[1] = 'feedback');