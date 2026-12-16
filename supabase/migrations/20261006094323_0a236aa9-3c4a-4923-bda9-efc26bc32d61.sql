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
    'Buzmark Consultants proposes to help ' || v_recipient || ' strengthen brand visibility, engage the right audience and achieve measurable growth through ' || NEW.title || ', strategic marketing, creative communication and professional consulting.',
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
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_order_documents() FROM PUBLIC, anon, authenticated;
UPDATE public.orders SET amount = amount WHERE id IS NOT NULL;