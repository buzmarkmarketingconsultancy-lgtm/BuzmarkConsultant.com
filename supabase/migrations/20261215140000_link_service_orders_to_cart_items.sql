ALTER TABLE public.orders
  ADD COLUMN cart_item_id uuid REFERENCES public.cart_items(id) ON DELETE SET NULL;

DO $$
DECLARE
  service_order record;
  matched_cart_item uuid;
BEGIN
  FOR service_order IN
    SELECT o.id, o.user_id, o.title, o.category, o.created_at
    FROM public.orders o
    WHERE o.booking_id IS NULL
      AND o.stage = 'request'
      AND o.amount_paid = 0
      AND o.title LIKE '% (service request)'
    ORDER BY o.created_at DESC
  LOOP
    matched_cart_item := NULL;

    SELECT ci.id
    INTO matched_cart_item
    FROM public.cart_items ci
    JOIN public.services s ON s.id = ci.service_id
    WHERE ci.user_id = service_order.user_id
      AND service_order.title = s.title || ' (service request)'
      AND service_order.category = s.category
      AND NOT EXISTS (
        SELECT 1
        FROM public.orders linked
        WHERE linked.cart_item_id = ci.id
      )
    ORDER BY abs(extract(epoch FROM (service_order.created_at - ci.created_at))), ci.created_at DESC
    LIMIT 1;

    IF matched_cart_item IS NOT NULL THEN
      UPDATE public.orders
      SET cart_item_id = matched_cart_item
      WHERE id = service_order.id;
    END IF;
  END LOOP;
END;
$$;

CREATE UNIQUE INDEX orders_cart_item_id_key
  ON public.orders (cart_item_id)
  WHERE cart_item_id IS NOT NULL;

NOTIFY pgrst, 'reload schema';
