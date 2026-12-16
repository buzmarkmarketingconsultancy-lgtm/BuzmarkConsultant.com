ALTER TABLE public.portfolio_media
  DROP CONSTRAINT IF EXISTS portfolio_media_media_type_check;

ALTER TABLE public.portfolio_media
  ADD CONSTRAINT portfolio_media_media_type_check
  CHECK (media_type IN ('image', 'video', 'document'));

NOTIFY pgrst, 'reload schema';
