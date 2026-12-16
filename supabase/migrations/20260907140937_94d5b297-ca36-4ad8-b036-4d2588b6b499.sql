CREATE OR REPLACE FUNCTION public.admin_issue_report(_user_id uuid, _kind text, _title text, _period text, _body jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_id uuid; v_prefix text := upper(left(replace(_kind,'_',''),3));
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can issue client reports';
  END IF;
  INSERT INTO public.client_notes (user_id, kind, doc_number, title, recipient, period, body, edited)
  VALUES (_user_id, _kind,
    'BM-' || v_prefix || '-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.note_number_seq')::text,4,'0'),
    _title, public.client_display_name(_user_id), _period, _body, true)
  RETURNING id INTO v_id;

  INSERT INTO public.notifications (user_id, title, body, type, link)
  VALUES (_user_id, 'New report available', _title, 'admin', '/dashboard?tab=notes');

  RETURN v_id;
END; $$;

REVOKE ALL ON FUNCTION public.admin_issue_report(uuid, text, text, text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_issue_report(uuid, text, text, text, jsonb) TO authenticated;