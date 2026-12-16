CREATE OR REPLACE FUNCTION public.kpi_staff_breakdown(_week date)
RETURNS TABLE (
  staff_id uuid,
  staff_name text,
  department text,
  role text,
  service_orders bigint,
  active_orders bigint,
  completed_orders bigint,
  meetings bigint,
  open_meetings bigint,
  pipeline_value numeric,
  meeting_pipeline_value numeric,
  weekly_revenue numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH bounds AS (
    SELECT _week AS starts_at, _week + 7 AS ends_at
  ),
  team AS (
    SELECT
      p.id,
      COALESCE(
        NULLIF(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
        'Team member'
      ) AS name,
      p.department,
      CASE
        WHEN bool_or(ur.role = 'admin') THEN 'Admin'
        WHEN bool_or(ur.role = 'ceo') THEN 'CEO'
        ELSE 'Staff'
      END AS role
    FROM profiles p
    JOIN user_roles ur ON ur.user_id = p.id
    WHERE ur.role IN ('staff', 'admin', 'ceo')
      AND (
        public.has_role(auth.uid(), 'admin')
        OR public.has_role(auth.uid(), 'ceo')
        OR p.id = auth.uid()
      )
    GROUP BY p.id, p.first_name, p.last_name, p.department
  ),
  service_order_metrics AS (
    SELECT
      o.assigned_to AS staff_id,
      count(*) FILTER (
        WHERE o.created_at >= bounds.starts_at
          AND o.created_at < bounds.ends_at
      ) AS service_orders,
      count(*) FILTER (
        WHERE o.stage NOT IN ('completed', 'closed')
          AND o.status <> 'cancelled'
      ) AS active_orders,
      count(*) FILTER (
        WHERE o.stage = 'completed'
          AND o.updated_at >= bounds.starts_at
          AND o.updated_at < bounds.ends_at
      ) AS completed_orders,
      COALESCE(sum(o.amount) FILTER (
        WHERE o.stage NOT IN ('completed', 'closed')
          AND o.status <> 'cancelled'
      ), 0) AS pipeline_value
    FROM orders o
    CROSS JOIN bounds
    WHERE o.assigned_to IS NOT NULL
      AND o.booking_id IS NULL
    GROUP BY o.assigned_to
  ),
  meeting_metrics AS (
    SELECT
      b.assigned_to AS staff_id,
      count(*) FILTER (
        WHERE b.booking_date >= bounds.starts_at
          AND b.booking_date < bounds.ends_at
          AND b.status <> 'cancelled'
      ) AS meetings,
      count(*) FILTER (
        WHERE b.status NOT IN ('sold', 'completed', 'closed', 'cancelled')
      ) AS open_meetings,
      COALESCE(sum(b.amount) FILTER (
        WHERE b.status NOT IN ('sold', 'completed', 'closed', 'cancelled')
      ), 0) AS meeting_pipeline_value
    FROM bookings b
    CROSS JOIN bounds
    WHERE b.assigned_to IS NOT NULL
    GROUP BY b.assigned_to
  ),
  revenue_rows AS (
    SELECT
      COALESCE(b.assigned_to, o.assigned_to) AS staff_id,
      p.amount
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    LEFT JOIN bookings b ON b.id = o.booking_id
    CROSS JOIN bounds
    WHERE p.status = 'confirmed'
      AND p.created_at >= bounds.starts_at
      AND p.created_at < bounds.ends_at
      AND COALESCE(b.assigned_to, o.assigned_to) IS NOT NULL
      AND (
        b.id IS NULL
        OR b.status NOT IN ('sold', 'completed', 'closed')
      )
    UNION ALL
    SELECT b.assigned_to AS staff_id, b.amount
    FROM bookings b
    CROSS JOIN bounds
    WHERE b.assigned_to IS NOT NULL
      AND b.status IN ('sold', 'completed', 'closed')
      AND b.revenue_recognized_at >= bounds.starts_at
      AND b.revenue_recognized_at < bounds.ends_at
  ),
  revenue_metrics AS (
    SELECT staff_id, COALESCE(sum(amount), 0) AS weekly_revenue
    FROM revenue_rows
    GROUP BY staff_id
  )
  SELECT
    team.id AS staff_id,
    team.name AS staff_name,
    team.department,
    team.role,
    COALESCE(service_order_metrics.service_orders, 0) AS service_orders,
    COALESCE(service_order_metrics.active_orders, 0) AS active_orders,
    COALESCE(service_order_metrics.completed_orders, 0) AS completed_orders,
    COALESCE(meeting_metrics.meetings, 0) AS meetings,
    COALESCE(meeting_metrics.open_meetings, 0) AS open_meetings,
    COALESCE(service_order_metrics.pipeline_value, 0) AS pipeline_value,
    COALESCE(meeting_metrics.meeting_pipeline_value, 0) AS meeting_pipeline_value,
    COALESCE(revenue_metrics.weekly_revenue, 0) AS weekly_revenue
  FROM team
  LEFT JOIN service_order_metrics ON service_order_metrics.staff_id = team.id
  LEFT JOIN meeting_metrics ON meeting_metrics.staff_id = team.id
  LEFT JOIN revenue_metrics ON revenue_metrics.staff_id = team.id
  ORDER BY team.name;
$$;

REVOKE ALL ON FUNCTION public.kpi_staff_breakdown(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kpi_staff_breakdown(date) TO authenticated;

NOTIFY pgrst, 'reload schema';
