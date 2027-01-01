-- Admins may move meetings to a later date, including dates manually blocked
-- for ordinary client bookings. Client booking inserts and updates still require
-- the selected date to remain available.
CREATE OR REPLACE FUNCTION public.reject_booking_on_blocked_date()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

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
