import { useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Printer, ReceiptText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatMoney, labelize, normalizeCompanyNameReferences } from "@/lib/brand";
import { exportOrderDocument } from "@/lib/order-document-download";
import type { DocumentData, DocumentLine } from "@/lib/order-document-pdf";
import { useTranslations } from "@/hooks/use-settings";

export type DocRow = DocumentData;
export type DocLine = DocumentLine;

function docLines(doc: DocRow): DocLine[] {
  return Array.isArray(doc.line_items) ? (doc.line_items as DocLine[]) : [];
}

export function DocumentCard({
  doc,
  client,
  actions,
}: {
  doc: DocRow;
  client: string;
  actions?: React.ReactNode;
}) {
  const t = useTranslations();
  const [exporting, setExporting] = useState(false);
  async function exportPdf(preview: boolean) {
    setExporting(true);
    try {
      await exportOrderDocument(doc, client, preview);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not generate document. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  }
  const balance = Math.max(0, Number(doc.subtotal) - Number(doc.amount_paid));
  return (
    <Card className="space-y-4 p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {doc.kind === "invoice" ? (
            <ReceiptText className="mt-0.5 size-5 text-brand" />
          ) : (
            <FileText className="mt-0.5 size-5 text-brand" />
          )}
          <div>
            <p className="font-display text-base font-bold text-navy">
              {normalizeCompanyNameReferences(doc.title)}
            </p>
            <p className="font-mono text-xs text-brand">{doc.doc_number}</p>
            <p className="text-xs text-muted-foreground">
              {t("Issued")} {formatDate(doc.issued_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="rounded-full">
            {labelize(doc.kind)} · {labelize(doc.status)}
          </Badge>
          {actions}
          <Button
            size="sm"
            variant="outline"
            disabled={exporting}
            onClick={() => void exportPdf(true)}
          >
            <Printer /> {t("View / print")}
          </Button>
          <Button
            size="sm"
            variant="brand"
            disabled={exporting}
            onClick={() => void exportPdf(false)}
          >
            <Download /> {exporting ? t("Generating…") : t("Download PDF")}
          </Button>
        </div>
      </div>

      {doc.summary && (
        <p className="text-sm text-muted-foreground">
          {normalizeCompanyNameReferences(doc.summary)}
        </p>
      )}

      <div className="divide-y divide-border rounded-lg border border-border">
        {docLines(doc).map((l, i) => (
          <div key={i} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span className="min-w-0 truncate text-navy">
              {l.description} <span className="text-xs text-muted-foreground">· {l.category}</span>
            </span>
            <span className="font-semibold text-navy">{formatMoney(Number(l.amount ?? 0))}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sand p-4 text-sm">
        <span className="text-muted-foreground">
          {t("Paid")} {formatMoney(Number(doc.amount_paid))} {t("of")}{" "}
          {formatMoney(Number(doc.subtotal))}
        </span>
        <span className="font-display text-lg font-extrabold text-navy">
          {t("Balance")} {formatMoney(balance)}
        </span>
      </div>

      {doc.terms && (
        <p className="text-xs text-muted-foreground">{normalizeCompanyNameReferences(doc.terms)}</p>
      )}
    </Card>
  );
}

/** Client-facing proposals and invoices, generated automatically per order. */
export function DocumentsPanel({ clientName }: { clientName: string }) {
  const { user } = useSession();
  const t = useTranslations();
  const docsQ = useQuery({
    queryKey: ["my-documents", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_documents")
        .select("*")
        .eq("user_id", user?.id ?? "")
        .order("issued_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DocRow[];
    },
  });

  if (docsQ.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!docsQ.data?.length)
    return (
      <Card className="p-12 text-center text-muted-foreground">
        {t(
          "Your proposals, invoices and client agreements appear here automatically once an order is opened.",
        )}
      </Card>
    );

  return (
    <div className="space-y-4">
      <Card className="border-brand/30 bg-brand/5 p-4 text-sm text-muted-foreground">
        {t(
          "Every order automatically generates a Buzmark proposal and client agreement, plus an invoice once the engagement is priced. Our team can correct a document if anything looks off.",
        )}
      </Card>
      {docsQ.data.map((d) => (
        <DocumentCard key={d.id} doc={d} client={clientName} />
      ))}
    </div>
  );
}
