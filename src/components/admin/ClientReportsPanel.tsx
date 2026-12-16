import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileBarChart, Plus, Printer, Trash2, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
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
import { formatDate } from "@/lib/brand";
import { NOTE_LABELS, noteSections, printNote, type NoteRow } from "@/lib/notes";

type Client = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  company?: string | null;
};

type Section = { heading: string; text: string };

/** Ready-made outlines so the admin only fills in the research findings. */
const TEMPLATES: Record<string, { label: string; title: string; sections: Section[] }> = {
  monthly_report: {
    label: "Monthly performance report",
    title: "Monthly report",
    sections: [
      { heading: "Executive summary", text: "" },
      { heading: "Research & data collected", text: "" },
      { heading: "Performance highlights", text: "" },
      { heading: "What the numbers mean", text: "" },
      { heading: "Recommendations", text: "" },
      { heading: "Next steps", text: "" },
    ],
  },
  market_research: {
    label: "Market research report",
    title: "Market research report",
    sections: [
      { heading: "Objective", text: "" },
      { heading: "Method & sources", text: "" },
      { heading: "Market findings", text: "" },
      { heading: "Competitor snapshot", text: "" },
      { heading: "Opportunities", text: "" },
      { heading: "Recommendations", text: "" },
    ],
  },
  brand_audit: {
    label: "Brand / campaign audit",
    title: "Brand audit report",
    sections: [
      { heading: "Scope of the audit", text: "" },
      { heading: "What we reviewed", text: "" },
      { heading: "Strengths", text: "" },
      { heading: "Gaps identified", text: "" },
      { heading: "Action plan", text: "" },
    ],
  },
};

const nameOf = (c?: Client) =>
  c
    ? c.company || [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "Client"
    : "Client";

const thisPeriod = () => new Date().toISOString().slice(0, 7);

/** Admin composes a written client report from real research data and publishes it to the client. */
export function ClientReportsPanel({ clients }: { clients: Client[] }) {
  const qc = useQueryClient();
  const [clientId, setClientId] = useState("");
  const [template, setTemplate] = useState("monthly_report");
  const [title, setTitle] = useState(TEMPLATES.monthly_report.title);
  const [period, setPeriod] = useState(thisPeriod());
  const [sections, setSections] = useState<Section[]>(TEMPLATES.monthly_report.sections);

  const reportsQ = useQuery({
    queryKey: ["admin-client-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_notes")
        .select(
          "id, user_id, order_id, kind, doc_number, title, recipient, period, body, status, issued_at",
        )
        .in("kind", ["monthly_report", "market_research", "brand_audit"])
        .order("issued_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return (data ?? []) as NoteRow[];
    },
  });

  function applyTemplate(key: string) {
    setTemplate(key);
    const t = TEMPLATES[key];
    setTitle(t.title);
    setSections(t.sections.map((s) => ({ ...s })));
  }

  function reset() {
    applyTemplate(template);
    setPeriod(thisPeriod());
  }

  const publish = useMutation({
    mutationFn: async () => {
      if (!clientId) throw new Error("Choose the client this report is for");
      const filled = sections
        .map((s) => ({ heading: s.heading.trim(), text: s.text.trim() }))
        .filter((s) => s.heading && s.text);
      if (!filled.length) throw new Error("Fill in at least one section before publishing");
      const client = clients.find((c) => c.id === clientId);
      const { error } = await supabase.rpc("admin_issue_report", {
        _user_id: clientId,
        _kind: template,
        _title: `${title.trim() || TEMPLATES[template].title} — ${nameOf(client)}`,
        _period: period || thisPeriod(),
        _body: filled,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Report published to the client dashboard");
      reset();
      void qc.invalidateQueries({ queryKey: ["admin-client-reports"] });
      void qc.invalidateQueries({ queryKey: ["client-notes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Report removed");
      void qc.invalidateQueries({ queryKey: ["admin-client-reports"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filledCount = sections.filter((s) => s.text.trim()).length;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card className="space-y-5 p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileBarChart className="size-5 text-brand" />
            <div>
              <h2 className="font-display text-base font-bold text-navy">Write a client report</h2>
              <p className="text-xs text-muted-foreground">
                Pick an outline, type in your research findings and publish it straight to the
                client&apos;s dashboard.
              </p>
            </div>
          </div>
          <Badge className="rounded-full bg-brand/12 text-brand">
            {filledCount}/{sections.length} sections filled
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Client</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger aria-label="Client">
                <SelectValue placeholder="Choose a client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {nameOf(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Report outline</Label>
            <Select value={template} onValueChange={applyTemplate}>
              <SelectTrigger aria-label="Report outline">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TEMPLATES).map(([k, t]) => (
                  <SelectItem key={k} value={k}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rep-title">Report title</Label>
            <Input id="rep-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rep-period">Period covered</Label>
            <Input
              id="rep-period"
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-3">
          {sections.map((s, i) => (
            <div key={i} className="rounded-xl border border-border p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={s.heading}
                  aria-label={`Section ${i + 1} heading`}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)),
                    )
                  }
                  className="h-9 font-semibold text-navy"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Remove section"
                  onClick={() => setSections((prev) => prev.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              </div>
              <Textarea
                rows={3}
                className="mt-2"
                placeholder="Type the findings, figures and observations for this section…"
                aria-label={`Section ${i + 1} content`}
                value={s.text}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)),
                  )
                }
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSections((prev) => [...prev, { heading: "", text: "" }])}
          >
            <Plus /> Add section
          </Button>
          <Button variant="ghost" size="sm" onClick={reset}>
            <Wand2 /> Reset outline
          </Button>
          <Button variant="brand" onClick={() => publish.mutate()} disabled={publish.isPending}>
            {publish.isPending ? "Publishing…" : "Publish to client"}
          </Button>
        </div>
      </Card>

      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-widest text-navy">
          Published reports
        </h3>
        {reportsQ.isLoading && <Skeleton className="h-40 w-full rounded-2xl" />}
        {(reportsQ.data ?? []).map((r) => (
          <Card key={r.id} className="space-y-2 p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge className="rounded-full bg-brand/12 text-brand">
                  {NOTE_LABELS[r.kind] ?? TEMPLATES[r.kind]?.label ?? r.kind}
                </Badge>
                <p className="mt-2 font-semibold text-navy">{r.title}</p>
                <p className="text-xs text-muted-foreground">
                  {r.doc_number} · {formatDate(r.issued_at)}
                  {r.period ? ` · ${r.period}` : ""}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Download report"
                  onClick={() => printNote(r, r.recipient ?? "Client")}
                >
                  <Printer />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Delete report"
                  onClick={() => remove.mutate(r.id)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </div>
            <p className="line-clamp-3 text-xs text-muted-foreground">{noteSections(r)[0]?.text}</p>
          </Card>
        ))}
        {!reportsQ.isLoading && !(reportsQ.data ?? []).length && (
          <Card className="p-10 text-center text-sm text-muted-foreground">
            No reports published yet.
          </Card>
        )}
      </div>
    </div>
  );
}
