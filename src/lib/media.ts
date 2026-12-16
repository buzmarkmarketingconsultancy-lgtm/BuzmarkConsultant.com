import { supabase } from "@/integrations/supabase/client";

export type MediaRow = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  media_type: string;
  url: string;
  storage_path: string | null;
  size_bytes: number | null;
  created_at: string;
};

export type EventRow = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  image_url: string | null;
  is_published: boolean;
};

export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

/** Portfolio bucket is private, so every stored file is served through a signed URL. */
export async function signMedia(rows: MediaRow[]): Promise<MediaRow[]> {
  const paths = rows.map((r) => r.storage_path).filter(Boolean) as string[];
  if (!paths.length) return rows;
  const { data, error } = await supabase.storage.from("portfolio").createSignedUrls(paths, 60 * 60);
  if (error) throw error;
  const byPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  const missingPaths: string[] = [];
  const signedRows = rows.map((r) => {
    if (!r.storage_path) return r;
    const signedUrl = byPath.get(r.storage_path);
    if (!signedUrl) {
      missingPaths.push(r.storage_path);
      return r;
    }
    return { ...r, url: signedUrl };
  });
  if (missingPaths.length) {
    throw new Error(`Could not create a view link for ${missingPaths.length} portfolio file(s).`);
  }
  return signedRows;
}

export async function fetchPortfolioMedia(): Promise<MediaRow[]> {
  const { data, error } = await supabase
    .from("portfolio_media")
    .select(
      "id, title, description, category, media_type, url, storage_path, size_bytes, created_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return signMedia((data ?? []) as MediaRow[]);
}

export async function fetchEvents(onlyPublished = true): Promise<EventRow[]> {
  let q = supabase
    .from("events")
    .select(
      "id, title, description, category, location, starts_at, ends_at, image_url, is_published",
    )
    .order("starts_at", { ascending: true });
  if (onlyPublished) q = q.eq("is_published", true);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as EventRow[];
}

export function formatEventDate(iso: string) {
  return new Date(iso).toLocaleString("en-KE", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
