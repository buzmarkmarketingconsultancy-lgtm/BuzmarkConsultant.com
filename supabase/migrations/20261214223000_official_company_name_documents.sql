CREATE OR REPLACE FUNCTION public.note_on_new_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text := COALESCE(NULLIF(NEW.company,''), NULLIF(NEW.first_name,''), split_part(COALESCE(NEW.email,'Client'),'@',1));
BEGIN
  PERFORM public.issue_client_note(NEW.id, 'welcome', 'Welcome to Buzmark Management Consultants',
    jsonb_build_array(
      jsonb_build_object('heading','Welcome', 'text','Dear ' || v_name || ', welcome to Buzmark Management Consultants. Thank you for choosing us as your growth partner.'),
      jsonb_build_object('heading','What happens next','text','Your client dashboard tracks every engagement through request, booking, payment, service delivery and completion. You can book meetings, settle deposits and download your documents at any time.'),
      jsonb_build_object('heading','Talk to us','text','Ruiru, Nairobi, Kenya · +254 705 242 144 · hello@buzmark.com')
    ));
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.notes_on_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text := public.client_display_name(NEW.user_id);
BEGIN
  PERFORM public.issue_client_note(NEW.user_id, 'agreement', 'Client agreement — ' || NEW.order_number,
    jsonb_build_array(
      jsonb_build_object('heading','Parties','text','This agreement is between Buzmark Management Consultants and ' || v_name || ' for ' || NEW.title || ' (' || NEW.category || ').'),
      jsonb_build_object('heading','Scope & delivery','text','Buzmark Management Consultants will deliver the engagement through the agreed pipeline: request, booking, payment, service delivery and completion. Timelines start once the deposit is settled.'),
      jsonb_build_object('heading','Payment terms','text','A deposit of 30% confirms the engagement. The balance is due before final handover. Payments are made via M-Pesa or bank transfer quoting ' || NEW.order_number || '.'),
      jsonb_build_object('heading','Confidentiality','text','Both parties keep shared business information confidential. Buzmark Management Consultants retains the right to showcase completed work unless the client requests otherwise in writing.')
    ), NEW.id);

  IF TG_OP = 'UPDATE' AND NEW.stage = 'service' AND OLD.stage IS DISTINCT FROM 'service' THEN
    PERFORM public.issue_client_note(NEW.user_id, 'content_usage', 'Content usage note — ' || NEW.order_number,
      jsonb_build_array(
        jsonb_build_object('heading','Ownership','text','All final content produced for ' || v_name || ' under ' || NEW.order_number || ' is owned by the client upon full settlement of the engagement.'),
        jsonb_build_object('heading','Permitted use','text','Content may be used across the client owned channels: website, social media, print and paid campaigns. Resale or transfer to third parties requires written consent.'),
        jsonb_build_object('heading','Credits & portfolio','text','Buzmark Management Consultants may display the work in its portfolio and profile documents while crediting ' || v_name || '.')
      ), NEW.id);
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.stage = 'completed' AND OLD.stage IS DISTINCT FROM 'completed' THEN
    PERFORM public.issue_client_note(NEW.user_id, 'thank_you', 'Thank you — ' || NEW.order_number,
      jsonb_build_array(
        jsonb_build_object('heading','Thank you','text','Dear ' || v_name || ', thank you for trusting Buzmark Management Consultants with ' || NEW.title || '. The engagement is now complete and all deliverables have been handed over.'),
        jsonb_build_object('heading','Keep growing','text','We would love to hear how the work performs. Share a review from your dashboard, and reach out whenever you are ready for the next phase.'),
        jsonb_build_object('heading','Contact','text','Ruiru, Nairobi, Kenya · +254 705 242 144 · hello@buzmark.com')
      ), NEW.id);
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.sync_order_documents()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_items jsonb;
  v_recipient text;
  v_deposit integer;
BEGIN
  SELECT COALESCE(NULLIF(CASE WHEN client_type IN ('business','organization') THEN company ELSE '' END, ''), NULLIF(concat_ws(' ', first_name, last_name), ''), 'our client') INTO v_recipient FROM public.profiles WHERE id = NEW.user_id;
  v_recipient := COALESCE(v_recipient, 'our client');
  v_deposit := CASE WHEN COALESCE(NEW.amount,0) > 0 AND COALESCE(NEW.deposit_amount,0) > 0 THEN round(NEW.deposit_amount / NEW.amount * 100)::integer ELSE 30 END;
  v_items := jsonb_build_array(jsonb_build_object('description',NEW.title,'category',NEW.category,'quantity',1,'amount',COALESCE(NEW.amount,0)));
  INSERT INTO public.order_documents(order_id,user_id,kind,doc_number,title,summary,line_items,subtotal,amount_paid,terms)
  VALUES(NEW.id,NEW.user_id,'proposal','BM-PRO-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.doc_number_seq')::text,4,'0'),'Proposal for ' || NEW.title,
    'Buzmark Management Consultants proposes to help ' || v_recipient || ' strengthen brand visibility, engage the right audience and achieve measurable growth through ' || NEW.title || ', strategic marketing, creative communication and professional consulting.',
    v_items,COALESCE(NEW.amount,0),COALESCE(NEW.amount_paid,0),
    'Payment: ' || v_deposit || '% deposit confirms the engagement; the balance is due before completion. Work outside the agreed scope is quoted separately. Proposal validity: 30 days.')
  ON CONFLICT(order_id,kind) DO UPDATE SET
    title = CASE WHEN public.order_documents.edited THEN public.order_documents.title ELSE EXCLUDED.title END,
    summary = CASE WHEN public.order_documents.edited THEN public.order_documents.summary ELSE EXCLUDED.summary END,
    terms = CASE WHEN public.order_documents.edited THEN public.order_documents.terms ELSE EXCLUDED.terms END,
    subtotal = CASE WHEN public.order_documents.edited THEN public.order_documents.subtotal ELSE EXCLUDED.subtotal END,
    line_items = CASE WHEN public.order_documents.edited THEN public.order_documents.line_items ELSE EXCLUDED.line_items END,
    amount_paid = EXCLUDED.amount_paid;
  IF COALESCE(NEW.amount,0) > 0 THEN
    INSERT INTO public.order_documents(order_id,user_id,kind,doc_number,title,summary,line_items,subtotal,amount_paid,terms,status)
    VALUES(NEW.id,NEW.user_id,'invoice','BM-INV-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.doc_number_seq')::text,4,'0'),'Invoice for ' || NEW.title,
      'Invoice raised against order ' || NEW.order_number || '.',v_items,COALESCE(NEW.amount,0),COALESCE(NEW.amount_paid,0),
      'Payable via confirmed M-Pesa or bank details. Quote the invoice number as the payment reference. Payment due date: as agreed.',
      CASE WHEN COALESCE(NEW.amount_paid,0) >= NEW.amount THEN 'paid' ELSE 'issued' END)
    ON CONFLICT(order_id,kind) DO UPDATE SET
      title = CASE WHEN public.order_documents.edited THEN public.order_documents.title ELSE EXCLUDED.title END,
      summary = CASE WHEN public.order_documents.edited THEN public.order_documents.summary ELSE EXCLUDED.summary END,
      terms = CASE WHEN public.order_documents.edited THEN public.order_documents.terms ELSE EXCLUDED.terms END,
      subtotal = CASE WHEN public.order_documents.edited THEN public.order_documents.subtotal ELSE EXCLUDED.subtotal END,
      line_items = CASE WHEN public.order_documents.edited THEN public.order_documents.line_items ELSE EXCLUDED.line_items END,
      amount_paid = EXCLUDED.amount_paid,
      status = CASE WHEN public.order_documents.edited THEN public.order_documents.status ELSE EXCLUDED.status END;
  END IF;
  INSERT INTO public.order_documents(order_id,user_id,kind,doc_number,title,summary,line_items,subtotal,amount_paid,terms,status)
  VALUES(NEW.id,NEW.user_id,'agreement','BM-AGR-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.doc_number_seq')::text,4,'0'),'Client agreement for ' || NEW.title,
    'Client service agreement covering ' || NEW.title || ' and the services listed in Schedule A.',v_items,COALESCE(NEW.amount,0),COALESCE(NEW.amount_paid,0),
    'Third-party costs such as advertising spend, domains, hosting, software, printing, transport or venue costs are excluded unless expressly included. Cancellation by written notice of 3 days.',
    'issued')
  ON CONFLICT(order_id,kind) DO UPDATE SET
    title = CASE WHEN public.order_documents.edited THEN public.order_documents.title ELSE EXCLUDED.title END,
    summary = CASE WHEN public.order_documents.edited THEN public.order_documents.summary ELSE EXCLUDED.summary END,
    terms = CASE WHEN public.order_documents.edited THEN public.order_documents.terms ELSE EXCLUDED.terms END,
    subtotal = CASE WHEN public.order_documents.edited THEN public.order_documents.subtotal ELSE EXCLUDED.subtotal END,
    line_items = CASE WHEN public.order_documents.edited THEN public.order_documents.line_items ELSE EXCLUDED.line_items END,
    amount_paid = EXCLUDED.amount_paid;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_order_documents() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.order_documents DROP CONSTRAINT IF EXISTS order_documents_kind_check;
ALTER TABLE public.order_documents ADD CONSTRAINT order_documents_kind_check
  CHECK (kind IN ('proposal','invoice','agreement'));

INSERT INTO public.order_documents(order_id,user_id,kind,doc_number,title,summary,line_items,subtotal,amount_paid,terms,status)
SELECT o.id, o.user_id, 'agreement',
  'BM-AGR-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.doc_number_seq')::text,4,'0'),
  'Client agreement for ' || o.title,
  'Client service agreement covering ' || o.title || ' and the services listed in Schedule A.',
  jsonb_build_array(jsonb_build_object('description',o.title,'category',o.category,'quantity',1,'amount',COALESCE(o.amount,0))),
  COALESCE(o.amount,0), COALESCE(o.amount_paid,0),
  'Third-party costs such as advertising spend, domains, hosting, software, printing, transport or venue costs are excluded unless expressly included. Cancellation by written notice of 3 days.',
  'issued'
FROM public.orders o
WHERE NOT EXISTS (
  SELECT 1 FROM public.order_documents d
  WHERE d.order_id = o.id AND d.kind = 'agreement'
);

UPDATE public.order_documents
SET summary = replace(
  replace(summary, 'Buzmark Marketing & Consulting', 'Buzmark Management Consultants'),
  'Buzmark Consultants',
  'Buzmark Management Consultants'
)
WHERE edited = false
  AND summary IS NOT NULL
  AND (
    summary LIKE '%Buzmark Marketing & Consulting%'
    OR summary LIKE '%Buzmark Consultants%'
  );
