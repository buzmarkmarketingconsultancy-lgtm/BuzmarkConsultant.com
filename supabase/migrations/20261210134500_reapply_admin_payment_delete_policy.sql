-- Ensure deployed databases have the payment delete policy used by the admin UI.
DROP POLICY IF EXISTS "Admins delete payments" ON public.payments;

CREATE POLICY "Admins delete payments"
ON public.payments
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

GRANT DELETE ON public.payments TO authenticated;
