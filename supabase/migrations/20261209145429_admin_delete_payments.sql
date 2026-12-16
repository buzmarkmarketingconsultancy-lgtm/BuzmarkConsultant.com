-- Allow admins to delete payment records from the admin payments table.
CREATE POLICY "Admins delete payments"
ON public.payments
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

GRANT DELETE ON public.payments TO authenticated;

-- Recalculate the order payment totals after a payment is deleted.
CREATE OR REPLACE FUNCTION public.recalculate_deleted_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_total numeric;
  v_paid numeric;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT amount INTO v_total FROM public.orders WHERE id = OLD.order_id;
  SELECT COALESCE(sum(amount), 0) INTO v_paid
    FROM public.payments
    WHERE order_id = OLD.order_id AND status = 'confirmed';

  UPDATE public.orders
     SET amount_paid = v_paid,
         payment_status = CASE
           WHEN v_paid >= COALESCE(v_total, 0) AND v_paid > 0 THEN 'paid'
           WHEN v_paid > 0 THEN 'deposit_paid'
           ELSE 'unpaid'
         END,
         stage = CASE
           WHEN v_paid >= COALESCE(v_total, 0) AND v_paid > 0 THEN 'service'
           WHEN v_paid > 0 THEN 'payment'
           ELSE stage
         END,
         status = CASE WHEN v_paid = 0 AND status = 'in_progress' THEN 'pending' ELSE status END
   WHERE id = OLD.order_id;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS payments_recalculate_after_delete ON public.payments;
CREATE TRIGGER payments_recalculate_after_delete
AFTER DELETE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.recalculate_deleted_payment();
