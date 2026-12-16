import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Megaphone, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchEvents, formatEventDate, type EventRow } from "@/lib/media";

type Client = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
};

const EMPTY = {
  title: "",
  description: "",
  category: "",
  location: "Ruiru, Nairobi, Kenya",
  starts_at: "",
  ends_at: "",
  image_url: "",
  is_published: true,
};

/** Full admin control over the upcoming events board plus client notifications. */
export function EventsAdminPanel({ clients }: { clients: Client[] }) {
  const qc = useQueryClient();
  const { user } = useSession();
  const [form, setForm] = useState({ ...EMPTY });
  const [editing, setEditing] = useState<string | null>(null);

  const eventsQ = useQuery({ queryKey: ["admin-events"], queryFn: () => fetchEvents(false) });

  const reset = () => {
    setForm({ ...EMPTY });
    setEditing(null);
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!form.title.trim() || !form.starts_at)
        throw new Error("Title and start date are required");
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
        location: form.location.trim() || null,
        starts_at: new Date(form.starts_at).toISOString(),
        ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
        image_url: form.image_url.trim() || null,
        is_published: form.is_published,
        created_by: user?.id ?? null,
      };
      const { error } = editing
        ? await supabase.from("events").update(payload).eq("id", editing)
        : await supabase.from("events").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(editing ? "Event updated" : "Event created");
      reset();
      void qc.invalidateQueries({ queryKey: ["admin-events"] });
      void qc.invalidateQueries({ queryKey: ["events", "published"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Event deleted");
      void qc.invalidateQueries({ queryKey: ["admin-events"] });
      void qc.invalidateQueries({ queryKey: ["events", "published"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const notify = useMutation({
    mutationFn: async (ev: EventRow) => {
      const rows = clients.map((c) => ({
        user_id: c.id,
        title: `Upcoming event: ${ev.title}`,
        body: `${formatEventDate(ev.starts_at)}${ev.location ? ` · ${ev.location}` : ""}`,
        type: "admin",
        link: "/dashboard?tab=events",
      }));
      if (!rows.length) throw new Error("No clients to notify");
      const { error } = await supabase.from("notifications").insert(rows);
      if (error) throw error;
      return rows.length;
    },
    onSuccess: (n) => toast.success(`${n} client${n === 1 ? "" : "s"} notified`),
    onError: (e: Error) => toast.error(e.message),
  });

  function edit(ev: EventRow) {
    setEditing(ev.id);
    setForm({
      title: ev.title,
      description: ev.description ?? "",
      category: ev.category ?? "",
      location: ev.location ?? "",
      starts_at: ev.starts_at.slice(0, 16),
      ends_at: ev.ends_at ? ev.ends_at.slice(0, 16) : "",
      image_url: ev.image_url ?? "",
      is_published: ev.is_published,
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
      <Card className="space-y-4 p-6 shadow-card">
        <div className="flex items-center gap-2">
          <CalendarPlus className="size-4 text-brand" />
          <h2 className="font-display text-base font-bold text-navy">
            {editing ? "Edit event" : "Create an event"}
          </h2>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ev-title">Title</Label>
          <Input
            id="ev-title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ev-start">Starts</Label>
            <Input
              id="ev-start"
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-end">Ends (optional)</Label>
            <Input
              id="ev-end"
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ev-cat">Category</Label>
            <Input
              id="ev-cat"
              placeholder="Training, Launch, Clinic…"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-loc">Location</Label>
            <Input
              id="ev-loc"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ev-img">Image URL (optional)</Label>
          <Input
            id="ev-img"
            value={form.image_url}
            onChange={(e) => setForm({ ...form, image_url: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ev-desc">Description</Label>
          <Textarea
            id="ev-desc"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border p-3">
          <div>
            <p className="text-sm font-semibold text-navy">Published</p>
            <p className="text-xs text-muted-foreground">Visible on the website and dashboards.</p>
          </div>
          <Switch
            checked={form.is_published}
            onCheckedChange={(v) => setForm({ ...form, is_published: v })}
            aria-label="Published"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="brand" onClick={() => save.mutate()} disabled={save.isPending}>
            {editing ? "Save changes" : "Create event"}
          </Button>
          {editing && (
            <Button variant="outline" onClick={reset}>
              Cancel
            </Button>
          )}
        </div>
      </Card>

      <div className="space-y-3">
        {eventsQ.isLoading && <Skeleton className="h-40 w-full rounded-2xl" />}
        {(eventsQ.data ?? []).map((ev) => (
          <Card key={ev.id} className="flex flex-wrap items-start justify-between gap-3 p-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-navy">{ev.title}</h3>
                {ev.category && (
                  <Badge className="rounded-full bg-brand/12 text-brand">{ev.category}</Badge>
                )}
                {!ev.is_published && <Badge variant="secondary">Draft</Badge>}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatEventDate(ev.starts_at)}
                {ev.location ? ` · ${ev.location}` : ""}
              </p>
              {ev.description && (
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{ev.description}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => edit(ev)}>
                <Pencil /> Edit
              </Button>
              <Button
                size="sm"
                variant="brand"
                onClick={() => notify.mutate(ev)}
                disabled={notify.isPending}
              >
                <Megaphone /> Notify clients
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => remove.mutate(ev.id)}
                disabled={remove.isPending}
              >
                <Trash2 /> Delete
              </Button>
            </div>
          </Card>
        ))}
        {!eventsQ.isLoading && !(eventsQ.data ?? []).length && (
          <Card className="p-10 text-center text-sm text-muted-foreground">
            No events yet — create the first one.
          </Card>
        )}
      </div>
    </div>
  );
}
