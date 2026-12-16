CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('photo', 'video')),
  media_path text NOT NULL DEFAULT '',
  thumbnail_path text NOT NULL DEFAULT '',
  video_url text NOT NULL DEFAULT '',
  customer_name text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_created_at_idx ON public.reviews (created_at DESC);
GRANT SELECT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reviews" ON public.reviews FOR SELECT TO anon USING (true);
CREATE POLICY "Read reviews" ON public.reviews FOR SELECT TO authenticated USING (true);
CREATE POLICY "Create reviews" ON public.reviews FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Update reviews" ON public.reviews FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Delete reviews" ON public.reviews FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));