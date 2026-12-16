ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS revenue_recognized_at timestamptz;

UPDATE public.bookings
   SET revenue_recognized_at = updated_at
 WHERE status IN ('sold','closed') AND revenue_recognized_at IS NULL;

CREATE OR REPLACE FUNCTION public.track_booking_revenue_recognition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status
      AND auth.uid() IS NOT NULL AND NOT public.is_team(auth.uid()) THEN
      RAISE EXCEPTION 'Only team members can change booking status';
    END IF;
  END IF;

  IF NEW.status IN ('sold','closed') THEN
    IF TG_OP = 'INSERT' THEN
      IF auth.uid() IS NOT NULL AND NOT public.is_team(auth.uid()) THEN
        RAISE EXCEPTION 'Only team members can complete bookings';
      END IF;
      NEW.revenue_recognized_at := now();
    ELSIF OLD.status NOT IN ('sold','closed') THEN
      NEW.revenue_recognized_at := now();
    ELSE
      NEW.revenue_recognized_at := OLD.revenue_recognized_at;
    END IF;
  ELSE
    NEW.revenue_recognized_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_track_revenue_recognition ON public.bookings;
CREATE TRIGGER bookings_track_revenue_recognition
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.track_booking_revenue_recognition();

CREATE OR REPLACE FUNCTION public.kpi_auto(_month date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s date := _month::date; e date := _month::date + 7; r jsonb;
BEGIN
  IF NOT public.is_team(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT jsonb_build_object(
    'leads', (SELECT count(*) FROM bookings WHERE created_at >= s AND created_at < e) + (SELECT count(*) FROM orders WHERE booking_id IS NULL AND created_at >= s AND created_at < e),
    'meetings', (SELECT count(*) FROM bookings WHERE booking_date >= s AND booking_date < e AND status <> 'cancelled'),
    'proposals', (SELECT count(*) FROM order_documents WHERE kind = 'proposal' AND issued_at >= s AND issued_at < e),
    'wins', (SELECT count(*) FROM orders WHERE created_at >= s AND created_at < e AND amount_paid > 0),
    'pipeline_value', (SELECT coalesce(sum(amount),0) FROM orders WHERE stage <> 'completed' AND status <> 'cancelled'),
    'monthly_revenue',
      (SELECT coalesce(sum(p.amount),0)
         FROM payments p
        WHERE p.created_at >= s AND p.created_at < e AND p.status = 'confirmed'
          AND NOT EXISTS (
            SELECT 1
              FROM orders o
              JOIN bookings b ON b.id = o.booking_id
             WHERE o.id = p.order_id AND b.status IN ('sold','closed')
          ))
      + (SELECT coalesce(sum(amount),0)
           FROM bookings
          WHERE status IN ('sold','closed')
            AND revenue_recognized_at >= s AND revenue_recognized_at < e),
    'revenue_by_service',
      (SELECT coalesce(jsonb_object_agg(cat, total),'{}'::jsonb)
         FROM (
           SELECT cat, sum(amount) AS total
             FROM (
               SELECT o.category AS cat, p.amount
                 FROM payments p
                 JOIN orders o ON o.id = p.order_id
                WHERE p.created_at >= s AND p.created_at < e AND p.status = 'confirmed'
                  AND NOT EXISTS (
                    SELECT 1
                      FROM bookings b
                     WHERE b.id = o.booking_id AND b.status IN ('sold','closed')
                  )
               UNION ALL
               SELECT service_category AS cat, amount
                 FROM bookings
                WHERE status IN ('sold','closed')
                  AND revenue_recognized_at >= s AND revenue_recognized_at < e
             ) revenue_rows
            GROUP BY cat
         ) service_totals),
    'outstanding_invoices', (SELECT coalesce(sum(amount - amount_paid),0) FROM orders WHERE amount > amount_paid AND status <> 'cancelled'),
    'new_clients', (SELECT count(*) FROM profiles p WHERE p.created_at >= s AND p.created_at < e AND NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = p.id AND ur.role IN ('admin','staff','ceo'))),
    'active_clients', (SELECT count(DISTINCT user_id) FROM orders WHERE stage <> 'completed' AND status <> 'cancelled'),
    'repeat_clients', (SELECT count(*) FROM (SELECT user_id FROM orders WHERE created_at < e GROUP BY user_id HAVING count(DISTINCT coalesce(group_id, id)) > 1 AND max(created_at) >= s) x),
    'client_satisfaction', (SELECT round(avg(rating)::numeric, 1) FROM reviews WHERE created_at >= s AND created_at < e),
    'inbound_enquiries', (SELECT count(*) FROM messages WHERE NOT from_admin AND created_at >= s AND created_at < e),
    'projects_completed', (SELECT count(*) FROM orders WHERE stage = 'completed' AND updated_at >= s AND updated_at < e),
    'projects_delayed', (SELECT count(*) FROM orders WHERE stage <> 'completed' AND deadline IS NOT NULL AND deadline < least(e, current_date)),
    'on_time_delivery', (SELECT CASE WHEN count(*) = 0 THEN NULL ELSE round(100.0 * count(*) FILTER (WHERE deadline IS NULL OR updated_at::date <= deadline) / count(*)) END FROM orders WHERE stage = 'completed' AND updated_at >= s AND updated_at < e)
  ) INTO r;
  RETURN r;
END $$;
