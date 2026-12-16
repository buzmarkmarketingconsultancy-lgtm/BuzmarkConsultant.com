REVOKE ALL ON FUNCTION public.issue_client_note(uuid, text, text, jsonb, uuid, text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.client_display_name(uuid) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.note_on_new_profile() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.notes_on_order() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_monthly_report(uuid, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.generate_monthly_report(uuid, date) TO authenticated, service_role;