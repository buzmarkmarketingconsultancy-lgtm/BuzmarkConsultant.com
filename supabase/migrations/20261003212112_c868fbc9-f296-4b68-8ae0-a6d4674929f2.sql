REVOKE EXECUTE ON FUNCTION public.kpi_auto(date) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_team(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kpi_auto(date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_team(uuid) TO authenticated;