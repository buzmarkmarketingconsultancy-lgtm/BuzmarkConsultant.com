import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FileSignature, Printer, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, normalizeCompanyNameReferences } from "@/lib/brand";
import { NOTE_HINTS, NOTE_LABELS, noteSections, printNote, type NoteRow } from "@/lib/notes";
import { useTranslations } from "@/hooks/use-settings";

function useClientNotes(userId?: string | null) {
  return useQuery({
    queryKey: ["client-notes", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_notes")
        .select(
          "id, user_id, order_id, kind, doc_number, title, recipient, period, body, status, issued_at",
        )
        .eq("user_id", userId!)
        .order("issued_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as NoteRow[];
    },
  });
}

export function NotesPanel({ clientName, userId }: { clientName: string; userId?: string | null }) {
  const { user } = useSession();
  const t = useTranslations();
  const id = userId ?? user?.id;
  const qc = useQueryClient();
  const notesQ = useClientNotes(id);

  const generate = useMutation({
    mutationFn: async () => {
      const month = new Date();
      const { error } = await supabase.rpc("generate_monthly_report", {
        _user_id: id!,
        _month: new Date(month.getFullYear(), month.getMonth(), 1).toISOString().slice(0, 10),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t("Monthly report generated from your activity"));
      qc.invalidateQueries({ queryKey: ["client-notes", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (notesQ.isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  const notes = notesQ.data ?? [];

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-navy">
            <FileSignature className="size-5 text-brand" /> {t("Notes, agreements & reports")}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t(
              "Generated automatically from your activity — welcome note, client agreement, content usage note, monthly report and thank you note.",
            )}
          </p>
        </div>
        <Button
          variant="brand"
          size="sm"
          onClick={() => generate.mutate()}
          disabled={generate.isPending}
        >
          <RefreshCw /> {t("Generate this month's report")}
        </Button>
      </Card>

      {notes.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          <Sparkles className="mx-auto mb-3 size-6 text-brand" />
          {t("Your documents will appear here as your engagements progress.")}
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {notes.map((note) => (
            <Card key={note.id} className="space-y-3 p-6 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge className="rounded-full bg-brand/12 text-brand">
                    {NOTE_LABELS[note.kind] ?? note.kind}
                  </Badge>
                  <h4 className="mt-2 font-display text-base font-bold text-navy">
                    {normalizeCompanyNameReferences(note.title)}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {note.doc_number} · {t("Issued")} {formatDate(note.issued_at)}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => printNote(note, clientName)}>
                  <Printer /> {t("Download")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{NOTE_HINTS[note.kind]}</p>
              <div className="space-y-2 border-t border-border pt-3">
                {noteSections(note)
                  .slice(0, 3)
                  .map((s, i) => (
                    <div key={i}>
                      <p className="text-xs font-bold uppercase tracking-wide text-navy">
                        {s.heading}
                      </p>
                      <p className="text-sm text-muted-foreground">{s.text}</p>
                    </div>
                  ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
