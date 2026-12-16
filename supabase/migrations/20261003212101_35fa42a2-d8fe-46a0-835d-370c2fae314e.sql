CREATE OR REPLACE FUNCTION public.is_team(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','staff','ceo'))
$$;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS assigned_to uuid;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS assigned_to uuid;

CREATE TABLE public.kpi_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL,
  metric text NOT NULL,
  value numeric,
  note text,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (month, metric)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kpi_entries TO authenticated;
GRANT ALL ON public.kpi_entries TO service_role;
ALTER TABLE public.kpi_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team reads KPIs" ON public.kpi_entries FOR SELECT TO authenticated USING (public.is_team(auth.uid()));
CREATE POLICY "Team inserts KPIs" ON public.kpi_entries FOR INSERT TO authenticated WITH CHECK (public.is_team(auth.uid()));
CREATE POLICY "Team updates KPIs" ON public.kpi_entries FOR UPDATE TO authenticated USING (public.is_team(auth.uid()));
CREATE POLICY "Team deletes KPIs" ON public.kpi_entries FOR DELETE TO authenticated USING (public.is_team(auth.uid()));
CREATE TRIGGER kpi_entries_updated BEFORE UPDATE ON public.kpi_entries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Staff see and progress work assigned to them
CREATE POLICY "Staff read assigned orders" ON public.orders FOR SELECT TO authenticated USING (assigned_to = auth.uid());
CREATE POLICY "Staff update assigned orders" ON public.orders FOR UPDATE TO authenticated USING (assigned_to = auth.uid());
CREATE POLICY "Staff read assigned bookings" ON public.bookings FOR SELECT TO authenticated USING (assigned_to = auth.uid());
CREATE POLICY "Staff update assigned bookings" ON public.bookings FOR UPDATE TO authenticated USING (assigned_to = auth.uid());
CREATE POLICY "Team reads profiles" ON public.profiles FOR SELECT TO authenticated USING (public.is_team(auth.uid()));
CREATE POLICY "Team reads roles" ON public.user_roles FOR SELECT TO authenticated USING (public.is_team(auth.uid()));

-- Automatic monthly figures, team only
CREATE OR REPLACE FUNCTION public.kpi_auto(_month date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s date := date_trunc('month', _month)::date; e date := (date_trunc('month', _month) + interval '1 month')::date; r jsonb;
BEGIN
  IF NOT public.is_team(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT jsonb_build_object(
    'leads', (SELECT count(*) FROM bookings WHERE created_at >= s AND created_at < e) + (SELECT count(*) FROM orders WHERE booking_id IS NULL AND created_at >= s AND created_at < e),
    'meetings', (SELECT count(*) FROM bookings WHERE booking_date >= s AND booking_date < e AND status <> 'cancelled'),
    'proposals', (SELECT count(*) FROM order_documents WHERE kind = 'proposal' AND issued_at >= s AND issued_at < e),
    'wins', (SELECT count(*) FROM orders WHERE created_at >= s AND created_at < e AND amount_paid > 0),
    'pipeline_value', (SELECT coalesce(sum(amount),0) FROM orders WHERE stage <> 'completed' AND status <> 'cancelled'),
    'monthly_revenue', (SELECT coalesce(sum(amount),0) FROM payments WHERE created_at >= s AND created_at < e AND status NOT IN ('failed','cancelled','pending')),
    'revenue_by_service', (SELECT coalesce(jsonb_object_agg(cat, total),'{}'::jsonb) FROM (SELECT o.category cat, sum(p.amount) total FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.created_at >= s AND p.created_at < e AND p.status NOT IN ('failed','cancelled','pending') GROUP BY o.category) x),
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
REVOKE EXECUTE ON FUNCTION public.kpi_auto(date) FROM anon;