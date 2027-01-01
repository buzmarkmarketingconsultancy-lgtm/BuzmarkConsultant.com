CREATE TABLE IF NOT EXISTS public.blocked_booking_dates (
  booking_date DATE PRIMARY KEY,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.blocked_booking_dates TO authenticated;
GRANT ALL ON public.blocked_booking_dates TO service_role;

ALTER TABLE public.blocked_booking_dates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read blocked booking dates" ON public.blocked_booking_dates;
CREATE POLICY "Authenticated users read blocked booking dates"
  ON public.blocked_booking_dates FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS "Admins block booking dates" ON public.blocked_booking_dates;
CREATE POLICY "Admins block booking dates"
  ON public.blocked_booking_dates FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins unblock booking dates" ON public.blocked_booking_dates;
CREATE POLICY "Admins unblock booking dates"
  ON public.blocked_booking_dates FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.reject_booking_on_blocked_date()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.blocked_booking_dates
    WHERE booking_date = NEW.booking_date
  ) THEN
    RAISE EXCEPTION 'This date is unavailable for booking'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_reject_blocked_date ON public.bookings;
CREATE TRIGGER bookings_reject_blocked_date
  BEFORE INSERT OR UPDATE OF booking_date ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.reject_booking_on_blocked_date();
