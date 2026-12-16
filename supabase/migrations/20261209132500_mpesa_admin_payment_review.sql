ALTER TABLE public.payments
  ALTER COLUMN status SET DEFAULT 'pending';

GRANT UPDATE (status) ON public.payments TO authenticated;

CREATE POLICY "Admins update payment status" ON public.payments
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.guard_payment_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending';
    ELSE
      RAISE EXCEPTION 'Only admins can update payment records';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payments_guard_status
  BEFORE INSERT OR UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.guard_payment_status();

CREATE OR REPLACE FUNCTION public.apply_payment_to_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total numeric;
  v_paid numeric;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status <> 'confirmed' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
    AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  SELECT amount INTO v_total FROM public.orders WHERE id = NEW.order_id;
  SELECT COALESCE(sum(amount), 0) INTO v_paid
    FROM public.payments
    WHERE order_id = NEW.order_id AND status = 'confirmed';

  UPDATE public.orders
     SET amount_paid = v_paid,
         payment_status = CASE
           WHEN v_paid >= COALESCE(v_total, 0) AND v_paid > 0 THEN 'paid'
           WHEN v_paid > 0 THEN 'deposit_paid'
           ELSE 'unpaid' END,
         stage = CASE
           WHEN v_paid >= COALESCE(v_total, 0) AND v_paid > 0 THEN 'service'
           WHEN v_paid > 0 THEN 'payment'
           ELSE stage END,
         status = CASE WHEN status = 'pending' AND v_paid > 0 THEN 'in_progress' ELSE status END
   WHERE id = NEW.order_id;

  IF NEW.status = 'confirmed'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'confirmed') THEN
    INSERT INTO public.order_events (order_id, event_type, to_value, note, actor_id)
    VALUES (NEW.order_id, 'payment_recorded', NEW.amount::text,
            initcap(NEW.kind) || ' payment via ' || NEW.method,
            COALESCE(auth.uid(), NEW.user_id));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payments_apply_to_order ON public.payments;
CREATE TRIGGER payments_apply_to_order
  AFTER INSERT OR UPDATE OF status ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.apply_payment_to_order();
