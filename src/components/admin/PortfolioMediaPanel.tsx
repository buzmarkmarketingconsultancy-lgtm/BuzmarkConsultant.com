import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Film, ImageIcon, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchPortfolioMedia, MAX_MEDIA_BYTES, type MediaRow } from "@/lib/media";

const DOC_TYPES = [
  "Branding work",
  "Event coverage",
  "Photography",
  "Videography",
  "Company profile",
  "Case study",
  "Certificate",
  "Report",
  "Other",
];

const mb = (b: number | null) => `${((b ?? 0) / (1024 * 1024)).toFixed(1)} MB`;

/** Admin upload of portfolio images and videos (up to 50 MB each). */
export function PortfolioMediaPanel() {
  const qc = useQueryClient();
  const { user } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const mediaQ = useQuery({ queryKey: ["portfolio-media"], queryFn: fetchPortfolioMedia });

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Choose a picture, video or document first");
      if (!category) throw new Error("Choose the type of document you are uploading");
      if (file.size > MAX_MEDIA_BYTES) throw new Error("Files must be 50 MB or smaller");
      const mediaType = file.type.startsWith("video")
        ? "video"
        : file.type.startsWith("image")
          ? "image"
          : "document";
      const path = `${user!.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error: upErr } = await supabase.storage
        .from("portfolio")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const { error } = await supabase.from("portfolio_media").insert({
        title: title.trim() || file.name,
        description: description.trim() || null,
        category: category.trim() || null,
        media_type: mediaType,
        url: path,
        storage_path: path,
        size_bytes: file.size,
        created_by: user?.id ?? null,
      });
      if (error) throw error;
    },

    onSuccess: () => {
      toast.success("Media uploaded to the portfolio");
      setTitle("");
      setCategory("");
      setDescription("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      void qc.invalidateQueries({ queryKey: ["portfolio-media"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (row: MediaRow) => {
      if (row.storage_path) await supabase.storage.from("portfolio").remove([row.storage_path]);
      const { error } = await supabase.from("portfolio_media").delete().eq("id", row.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Media removed");
      void qc.invalidateQueries({ queryKey: ["portfolio-media"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
      <Card className="space-y-4 p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Upload className="size-4 text-brand" />
          <h2 className="font-display text-base font-bold text-navy">Upload portfolio media</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Pictures, videos and documents (PDF, Word, PowerPoint) up to 50 MB each. Uploads appear on
          the public portfolio page under their own slot.
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="pm-file">File</Label>
          <Input
            id="pm-file"
            ref={fileRef}
            type="file"
            accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />

          {file && (
            <p className="text-xs text-muted-foreground">
              {file.name} · {mb(file.size)}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pm-title">Title</Label>
          <Input id="pm-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pm-cat">Type of document</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="pm-cat" aria-label="Type of document">
              <SelectValue placeholder="Choose what this upload is" />
            </SelectTrigger>
            <SelectContent>
              {DOC_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pm-desc">Description</Label>
          <Textarea
            id="pm-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <Button variant="brand" onClick={() => upload.mutate()} disabled={upload.isPending}>
          <Upload /> {upload.isPending ? "Uploading…" : "Upload"}
        </Button>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {mediaQ.isLoading &&
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-52 rounded-2xl" />)}
        {(mediaQ.data ?? []).map((m) => (
          <Card key={m.id} className="overflow-hidden p-0 shadow-card">
            {m.media_type === "video" ? (
              <video src={m.url} controls className="h-40 w-full bg-navy object-cover" />
            ) : m.media_type === "image" ? (
              <img src={m.url} alt={m.title} className="h-40 w-full object-cover" loading="lazy" />
            ) : (
              <div className="flex h-40 w-full items-center justify-center bg-navy/5">
                <FileText className="size-10 text-brand" />
              </div>
            )}
            <div className="space-y-2 p-4">
              <div className="flex items-center gap-2">
                {m.media_type === "video" ? (
                  <Film className="size-4 text-brand" />
                ) : m.media_type === "image" ? (
                  <ImageIcon className="size-4 text-brand" />
                ) : (
                  <FileText className="size-4 text-brand" />
                )}
                <p className="truncate text-sm font-semibold text-navy">{m.title}</p>
              </div>

              {m.category && (
                <Badge className="rounded-full bg-brand/12 text-brand">{m.category}</Badge>
              )}
              <p className="text-xs text-muted-foreground">{mb(m.size_bytes)}</p>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => remove.mutate(m)}
                disabled={remove.isPending}
              >
                <Trash2 /> Delete
              </Button>
            </div>
          </Card>
        ))}
        {!mediaQ.isLoading && !(mediaQ.data ?? []).length && (
          <Card className="p-10 text-center text-sm text-muted-foreground sm:col-span-2 xl:col-span-3">
            No portfolio media uploaded yet.
          </Card>
        )}
      </div>
    </div>
  );
}
