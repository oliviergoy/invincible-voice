CREATE TABLE public.user_favorites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 sentence text NOT NULL CHECK (length(btrim(sentence)) > 0 AND length(sentence) <= 20000),
 mode text NOT NULL CHECK (mode IN ('dire','ask')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX user_favorites_sentence_idx ON public.user_favorites (user_id, md5(sentence));
CREATE INDEX user_favorites_user_created_idx ON public.user_favorites (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.user_favorites TO authenticated;
GRANT ALL ON public.user_favorites TO service_role;
ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own favorites" ON public.user_favorites FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Add own favorites" ON public.user_favorites FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Remove own favorites" ON public.user_favorites FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);