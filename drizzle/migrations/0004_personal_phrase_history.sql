CREATE TABLE public.user_phrase_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 position bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 mode text NOT NULL CHECK (mode IN ('dire','ask')),
 sentence text NOT NULL CHECK (length(btrim(sentence)) BETWEEN 1 AND 20000),
 prompt text NOT NULL DEFAULT '' CHECK (length(prompt) <= 20000),
 edited boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.user_phrase_history TO authenticated;
GRANT UPDATE (sentence, edited) ON public.user_phrase_history TO authenticated;
GRANT ALL ON public.user_phrase_history TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.user_phrase_history_position_seq TO authenticated, service_role;
ALTER TABLE public.user_phrase_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY history_select ON public.user_phrase_history FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY history_insert ON public.user_phrase_history FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY history_update ON public.user_phrase_history FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY history_delete ON public.user_phrase_history FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX history_owner_order ON public.user_phrase_history (user_id, position DESC);
CREATE FUNCTION public.lock_phrase_history() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 41));
 RETURN NEW;
END;
$$;
CREATE FUNCTION public.trim_phrase_history() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 DELETE FROM public.user_phrase_history WHERE user_id = NEW.user_id AND id IN (
  SELECT id FROM public.user_phrase_history WHERE user_id = NEW.user_id ORDER BY position DESC OFFSET 50
 );
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.lock_phrase_history(), public.trim_phrase_history() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER history_lock BEFORE INSERT ON public.user_phrase_history FOR EACH ROW EXECUTE FUNCTION public.lock_phrase_history();
CREATE TRIGGER history_limit AFTER INSERT ON public.user_phrase_history FOR EACH ROW EXECUTE FUNCTION public.trim_phrase_history();