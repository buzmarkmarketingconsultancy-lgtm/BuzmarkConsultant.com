-- Adds one-day-before and day-of-booking dashboard reminders.
-- Google Calendar .ics invitations provide the email/calendar alerts in user calendars.
CREATE OR REPLACE FUNCTION public.create_booking_notifications()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, body, type, link)
    VALUES (
      NEW.user_id,
      'Meeting booked',
      NEW.service_category || ' · ' || NEW.booking_date::text || ' at ' || NEW.booking_time,
      'booking',
      '/meetings'
    );
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS booking_notification_after_insert ON public.bookings;
CREATE TRIGGER booking_notification_after_insert
AFTER INSERT ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.create_booking_notifications();

CREATE OR REPLACE FUNCTION public.create_booking_reminders()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, body, type, link)
  SELECT
    b.user_id,
    'Meeting tomorrow',
    b.service_category || ' · ' || b.booking_date::text || ' at ' || b.booking_time,
    'booking',
    '/meetings'
  FROM public.bookings b
  WHERE b.status <> 'cancelled'
    AND b.booking_date = current_date + 1
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = b.user_id
        AND n.title = 'Meeting tomorrow'
        AND n.body = b.service_category || ' · ' || b.booking_date::text || ' at ' || b.booking_time
    );

  INSERT INTO public.notifications (user_id, title, body, type, link)
  SELECT
    b.user_id,
    'Meeting today',
    b.service_category || ' · ' || b.booking_date::text || ' at ' || b.booking_time,
    'booking',
    '/meetings'
  FROM public.bookings b
  WHERE b.status <> 'cancelled'
    AND b.booking_date = current_date
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = b.user_id
        AND n.title = 'Meeting today'
        AND n.body = b.service_category || ' · ' || b.booking_date::text || ' at ' || b.booking_time
    );
END $$;

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'buzmark_booking_reminders'
  ) THEN
    PERFORM cron.schedule(
      'buzmark_booking_reminders',
      '0 8 * * *',
      'SELECT public.create_booking_reminders()'
    );
  END IF;
END $$;
