import { supabase } from "@/integrations/supabase/client";
import { COMPANY_LOGO_PATH, COMPANY_NAME, DEPOSIT_RATE } from "@/lib/brand";
import type { DocumentData, DocumentPalette } from "@/lib/order-document-pdf";

/** Both admin and client use the same renderer and RLS-protected saved information. */
export async function exportOrderDocument(
  doc: DocumentData,
  fallbackName: string,
  preview = false,
) {
  const [
    { data: profile, error: profileError },
    { data: order, error: orderError },
    { buildOrderDocumentPdf },
    logoResponse,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("first_name,last_name,company,client_type,email,phone")
      .eq("id", doc.user_id)
      .maybeSingle(),
    supabase
      .from("orders")
      .select("title,order_number,notes,deadline,deposit_amount,amount")
      .eq("id", doc.order_id)
      .maybeSingle(),
    import("@/lib/order-document-pdf"),
    fetch(COMPANY_LOGO_PATH),
  ]);
  if (profileError) throw profileError;
  if (orderError) throw orderError;
  if (!logoResponse.ok) {
    throw new Error(`Unable to load the company logo (HTTP ${logoResponse.status}).`);
  }
  const logoData = new Uint8Array(await logoResponse.arrayBuffer());
  const contact =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || fallbackName;
  const recipient =
    profile?.client_type !== "individual" && profile?.company ? profile.company : contact;
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(`--document-${name}`).trim();
  const palette: DocumentPalette = {
    navy: token("navy"),
    orange: token("orange"),
    muted: token("muted"),
    ink: token("ink"),
    paper: token("paper"),
  };
  const pdf = buildOrderDocumentPdf(
    doc,
    {
      recipient,
      contact,
      email: profile?.email || "",
      phone: profile?.phone || "",
      project: order?.title || doc.title,
      orderNumber: order?.order_number || doc.doc_number,
      need: order?.notes || "",
      deadline: order?.deadline || null,
      depositPercent:
        order?.amount && order.deposit_amount > 0
          ? Math.round((order.deposit_amount / order.amount) * 100)
          : Math.round(DEPOSIT_RATE * 100),
      depositAmount: Number(order?.deposit_amount ?? 0),
      logoData,
      // Do not put the checkout's placeholder account numbers onto payable invoices.
      paymentDetails: "Request confirmed bank / M-Pesa payment details from Buzmark.",
      accountName: COMPANY_NAME,
    },
    palette,
  );
  if (preview) {
    const url = URL.createObjectURL(pdf.output("blob"));
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    // Browsers may return null with noopener even when a tab opens; download remains available separately.
    void opened;
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  } else pdf.save(`${doc.doc_number.replace(/[^a-zA-Z0-9_-]/g, "-")}.pdf`);
}
