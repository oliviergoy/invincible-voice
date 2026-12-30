ALTER TABLE public.user_settings
  ADD COLUMN history_limit integer NOT NULL DEFAULT 50;

ALTER TABLE public.user_settings
  ADD CONSTRAINT user_settings_history_limit_check
  CHECK (history_limit IN (50, 75, 100, 125));

CREATE OR REPLACE FUNCTION public.trim_phrase_history() RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  keep_count integer;
BEGIN
  SELECT s.history_limit INTO keep_count
  FROM public.user_settings s
  WHERE s.user_id = NEW.user_id;

  keep_count := COALESCE(keep_count, 50);

  DELETE FROM public.user_phrase_history
  WHERE user_id = NEW.user_id
    AND id IN (
      SELECT id
      FROM public.user_phrase_history
      WHERE user_id = NEW.user_id
      ORDER BY position DESC
      OFFSET keep_count
    );
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_settings_history_limit
AFTER UPDATE OF history_limit ON public.user_settings
FOR EACH ROW
WHEN (OLD.history_limit IS DISTINCT FROM NEW.history_limit)
EXECUTE FUNCTION public.trim_phrase_history();