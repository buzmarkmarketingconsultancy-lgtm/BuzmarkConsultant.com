INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('avatars', 'avatars', false, 5242880),
  ('portfolio', 'portfolio', false, 52428800)
ON CONFLICT (id) DO NOTHING;
