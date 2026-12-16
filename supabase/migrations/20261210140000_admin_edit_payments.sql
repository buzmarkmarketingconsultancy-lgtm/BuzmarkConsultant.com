GRANT UPDATE (amount, kind, method, reference, payer_phone, status)
ON public.payments TO authenticated;

DROP POLICY IF EXISTS "Admins edit payment details" ON public.payments;
CREATE POLICY "Admins edit payment details"
ON public.payments
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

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
    AND OLD.status IS NOT DISTINCT FROM NEW.status
    AND OLD.amount IS NOT DISTINCT FROM NEW.amount THEN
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

  IF TG_OP = 'UPDATE' AND OLD.amount IS DISTINCT FROM NEW.amount THEN
    INSERT INTO public.order_events (order_id, event_type, from_value, to_value, note, actor_id)
    VALUES (
      NEW.order_id,
      'amount_changed',
      OLD.amount::text,
      NEW.amount::text,
      'Payment amount updated',
      auth.uid()
    );
  END IF;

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
  AFTER INSERT OR UPDATE OF status, amount ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.apply_payment_to_order();
