-- ============ FRESH START ============
TRUNCATE TABLE public.order_events, public.order_documents, public.payments, public.messages,
  public.notifications, public.reviews, public.cart_items, public.orders, public.bookings,
  public.activity_logs RESTART IDENTITY CASCADE;

-- ============ CLIENT NOTES (system generated documents) ============
CREATE TABLE public.client_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('welcome','content_usage','monthly_report','thank_you','agreement')),
  doc_number text NOT NULL,
  title text NOT NULL,
  recipient text,
  period text,
  body jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'issued',
  edited boolean NOT NULL DEFAULT false,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX client_notes_unique_kind ON public.client_notes (user_id, kind, COALESCE(order_id, '00000000-0000-0000-0000-000000000000'::uuid), COALESCE(period, ''));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_notes TO authenticated;
GRANT ALL ON public.client_notes TO service_role;
ALTER TABLE public.client_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients read own notes" ON public.client_notes FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Admins manage notes" ON public.client_notes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER client_notes_updated BEFORE UPDATE ON public.client_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE SEQUENCE IF NOT EXISTS public.note_number_seq;

-- helper: friendly recipient name (company, else first name, else email)
CREATE OR REPLACE FUNCTION public.client_display_name(_user_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(NULLIF(p.company,''), NULLIF(p.first_name,''), split_part(COALESCE(p.email,'Client'),'@',1))
  FROM public.profiles p WHERE p.id = _user_id;
$$;

CREATE OR REPLACE FUNCTION public.issue_client_note(
  _user_id uuid, _kind text, _title text, _body jsonb,
  _order_id uuid DEFAULT NULL, _period text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_prefix text := upper(left(replace(_kind,'_',''),3));
BEGIN
  INSERT INTO public.client_notes (user_id, order_id, kind, doc_number, title, recipient, period, body)
  VALUES (_user_id, _order_id, _kind,
    'BM-' || v_prefix || '-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.note_number_seq')::text,4,'0'),
    _title, public.client_display_name(_user_id), _period, _body)
  ON CONFLICT DO NOTHING;
END; $$;

-- welcome note on profile creation
CREATE OR REPLACE FUNCTION public.note_on_new_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text := COALESCE(NULLIF(NEW.company,''), NULLIF(NEW.first_name,''), split_part(COALESCE(NEW.email,'Client'),'@',1));
BEGIN
  PERFORM public.issue_client_note(NEW.id, 'welcome', 'Welcome to Buzmark Consultants',
    jsonb_build_array(
      jsonb_build_object('heading','Welcome', 'text','Dear ' || v_name || ', welcome to Buzmark Marketing & Consulting. Thank you for choosing us as your growth partner.'),
      jsonb_build_object('heading','What happens next','text','Your client dashboard tracks every engagement through request, booking, payment, service delivery and completion. You can book meetings, settle deposits and download your documents at any time.'),
      jsonb_build_object('heading','Talk to us','text','Ruiru, Nairobi, Kenya · +254 705 242 144 · hello@buzmark.com')
    ));
  RETURN NEW;
END; $$;
CREATE TRIGGER profiles_welcome_note AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.note_on_new_profile();

-- agreement + content usage + thank you notes driven by order activity
CREATE OR REPLACE FUNCTION public.notes_on_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text := public.client_display_name(NEW.user_id);
BEGIN
  PERFORM public.issue_client_note(NEW.user_id, 'agreement', 'Client agreement — ' || NEW.order_number,
    jsonb_build_array(
      jsonb_build_object('heading','Parties','text','This agreement is between Buzmark Marketing & Consulting and ' || v_name || ' for ' || NEW.title || ' (' || NEW.category || ').'),
      jsonb_build_object('heading','Scope & delivery','text','Buzmark will deliver the engagement through the agreed pipeline: request, booking, payment, service delivery and completion. Timelines start once the deposit is settled.'),
      jsonb_build_object('heading','Payment terms','text','A deposit of 30% confirms the engagement. The balance is due before final handover. Payments are made via M-Pesa or bank transfer quoting ' || NEW.order_number || '.'),
      jsonb_build_object('heading','Confidentiality','text','Both parties keep shared business information confidential. Buzmark retains the right to showcase completed work unless the client requests otherwise in writing.')
    ), NEW.id);

  IF TG_OP = 'UPDATE' AND NEW.stage = 'service' AND OLD.stage IS DISTINCT FROM 'service' THEN
    PERFORM public.issue_client_note(NEW.user_id, 'content_usage', 'Content usage note — ' || NEW.order_number,
      jsonb_build_array(
        jsonb_build_object('heading','Ownership','text','All final content produced for ' || v_name || ' under ' || NEW.order_number || ' is owned by the client upon full settlement of the engagement.'),
        jsonb_build_object('heading','Permitted use','text','Content may be used across the client owned channels: website, social media, print and paid campaigns. Resale or transfer to third parties requires written consent.'),
        jsonb_build_object('heading','Credits & portfolio','text','Buzmark may display the work in its portfolio and profile documents while crediting ' || v_name || '.')
      ), NEW.id);
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.stage = 'completed' AND OLD.stage IS DISTINCT FROM 'completed' THEN
    PERFORM public.issue_client_note(NEW.user_id, 'thank_you', 'Thank you — ' || NEW.order_number,
      jsonb_build_array(
        jsonb_build_object('heading','Thank you','text','Dear ' || v_name || ', thank you for trusting Buzmark with ' || NEW.title || '. The engagement is now complete and all deliverables have been handed over.'),
        jsonb_build_object('heading','Keep growing','text','We would love to hear how the work performs. Share a review from your dashboard, and reach out whenever you are ready for the next phase.'),
        jsonb_build_object('heading','Contact','text','Ruiru, Nairobi, Kenya · +254 705 242 144 · hello@buzmark.com')
      ), NEW.id);
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER orders_client_notes AFTER INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.notes_on_order();

-- monthly report generated on demand from real activity
CREATE OR REPLACE FUNCTION public.generate_monthly_report(_user_id uuid, _month date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date := date_trunc('month', _month)::date;
  v_end date := (date_trunc('month', _month) + interval '1 month')::date;
  v_name text := public.client_display_name(_user_id);
  v_orders int; v_completed int; v_paid numeric; v_meetings int; v_period text := to_char(v_start,'YYYY-MM');
BEGIN
  SELECT count(*), count(*) FILTER (WHERE stage='completed') INTO v_orders, v_completed
    FROM public.orders WHERE user_id=_user_id AND created_at < v_end;
  SELECT COALESCE(sum(amount),0) INTO v_paid FROM public.payments
    WHERE user_id=_user_id AND status='confirmed' AND created_at >= v_start AND created_at < v_end;
  SELECT count(*) INTO v_meetings FROM public.bookings
    WHERE user_id=_user_id AND booking_date >= v_start AND booking_date < v_end;

  PERFORM public.issue_client_note(_user_id, 'monthly_report',
    'Monthly report — ' || to_char(v_start,'Month YYYY'),
    jsonb_build_array(
      jsonb_build_object('heading','Summary','text','Activity report for ' || v_name || ' covering ' || to_char(v_start,'Month YYYY') || '.'),
      jsonb_build_object('heading','Engagements','text', v_orders || ' engagement(s) on record, ' || v_completed || ' completed to date.'),
      jsonb_build_object('heading','Meetings','text', v_meetings || ' consultation(s) scheduled this month.'),
      jsonb_build_object('heading','Payments','text','KES ' || to_char(v_paid,'FM999,999,999') || ' settled this month.'),
      jsonb_build_object('heading','Next steps','text','Our team will continue executing the active pipeline and share deliverables through your dashboard.')
    ), NULL, v_period);
END; $$;

REVOKE ALL ON FUNCTION public.generate_monthly_report(uuid, date) FROM public;
GRANT EXECUTE ON FUNCTION public.generate_monthly_report(uuid, date) TO authenticated, service_role;

-- ============ EVENTS ============
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  location text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  image_url text,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published events" ON public.events FOR SELECT USING (is_published OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage events" ON public.events FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER events_updated BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ PORTFOLIO MEDIA ============
CREATE TABLE public.portfolio_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  media_type text NOT NULL DEFAULT 'image' CHECK (media_type IN ('image','video')),
  url text NOT NULL,
  storage_path text,
  size_bytes bigint,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.portfolio_media TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.portfolio_media TO authenticated;
GRANT ALL ON public.portfolio_media TO service_role;
ALTER TABLE public.portfolio_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view portfolio media" ON public.portfolio_media FOR SELECT USING (true);
CREATE POLICY "Admins manage portfolio media" ON public.portfolio_media FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER portfolio_media_updated BEFORE UPDATE ON public.portfolio_media
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ LOGIN ANALYTICS ============
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS client_type text;
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS client_type text;