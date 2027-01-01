CREATE TABLE IF NOT EXISTS public.admin_calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_date DATE NOT NULL,
  event_time TIME NOT NULL,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.admin_calendar_events TO authenticated;
GRANT ALL ON public.admin_calendar_events TO service_role;

ALTER TABLE public.admin_calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read calendar events" ON public.admin_calendar_events;
CREATE POLICY "Admins read calendar events"
  ON public.admin_calendar_events FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins create calendar events" ON public.admin_calendar_events;
CREATE POLICY "Admins create calendar events"
  ON public.admin_calendar_events FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete calendar events" ON public.admin_calendar_events;
CREATE POLICY "Admins delete calendar events"
  ON public.admin_calendar_events FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
