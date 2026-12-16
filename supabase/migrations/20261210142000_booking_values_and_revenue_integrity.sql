ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS amount numeric NOT NULL DEFAULT 0;

UPDATE public.bookings b
   SET amount = COALESCE((
     SELECT sum(o.amount)
       FROM public.orders o
      WHERE o.booking_id = b.id
   ), 0)
 WHERE b.amount IS DISTINCT FROM COALESCE((
   SELECT sum(o.amount)
     FROM public.orders o
    WHERE o.booking_id = b.id
 ), 0);

CREATE OR REPLACE FUNCTION public.guard_booking_amount_matches_orders()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_expected numeric;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.amount IS NOT DISTINCT FROM OLD.amount THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(sum(o.amount), 0) INTO v_expected
    FROM public.orders o
   WHERE o.booking_id = NEW.id;

  IF NEW.amount IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'Booking amount is derived from its linked orders';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_amount_matches_orders ON public.bookings;
CREATE TRIGGER bookings_amount_matches_orders
  BEFORE INSERT OR UPDATE OF amount ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_amount_matches_orders();

CREATE OR REPLACE FUNCTION public.sync_booking_amount_from_orders()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking_id uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.booking_id IS DISTINCT FROM NEW.booking_id
    AND OLD.booking_id IS NOT NULL THEN
    PERFORM 1 FROM public.bookings WHERE id = OLD.booking_id FOR UPDATE;
    IF FOUND THEN
      UPDATE public.bookings b
         SET amount = COALESCE((
           SELECT sum(o.amount) FROM public.orders o WHERE o.booking_id = b.id
         ), 0)
       WHERE b.id = OLD.booking_id;
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_booking_id := OLD.booking_id;
  ELSE
    v_booking_id := NEW.booking_id;
  END IF;

  IF v_booking_id IS NOT NULL THEN
    PERFORM 1 FROM public.bookings WHERE id = v_booking_id FOR UPDATE;
    IF FOUND THEN
      UPDATE public.bookings b
         SET amount = COALESCE((
           SELECT sum(o.amount) FROM public.orders o WHERE o.booking_id = b.id
         ), 0)
       WHERE b.id = v_booking_id;
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_sync_booking_amount ON public.orders;
CREATE TRIGGER orders_sync_booking_amount
  AFTER INSERT OR DELETE OR UPDATE OF amount, booking_id ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.sync_booking_amount_from_orders();

-- Deal value is shown on bookings, but revenue is counted only from confirmed payments.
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
    'monthly_revenue', (SELECT coalesce(sum(amount),0) FROM payments WHERE created_at >= s AND created_at < e AND status = 'confirmed'),
    'revenue_by_service', (SELECT coalesce(jsonb_object_agg(cat, total),'{}'::jsonb) FROM (SELECT o.category cat, sum(p.amount) total FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.created_at >= s AND p.created_at < e AND p.status = 'confirmed' GROUP BY o.category) x),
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
