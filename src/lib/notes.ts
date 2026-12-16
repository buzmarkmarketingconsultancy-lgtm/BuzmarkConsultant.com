import {
  COMPANY_LOGO_PATH,
  COMPANY_NAME,
  formatDate,
  normalizeCompanyNameReferences,
} from "@/lib/brand";

export const NOTE_KINDS = [
  "welcome",
  "agreement",
  "content_usage",
  "monthly_report",
  "thank_you",
] as const;

export type NoteKind = (typeof NOTE_KINDS)[number];

export const NOTE_LABELS: Record<string, string> = {
  welcome: "Welcome note",
  agreement: "Client agreement",
  content_usage: "Content usage note",
  monthly_report: "Monthly report",
  thank_you: "Thank you note",
  market_research: "Market research report",
  brand_audit: "Brand audit report",
};

export const NOTE_HINTS: Record<string, string> = {
  welcome: "Issued automatically when your account is created.",
  agreement: "Issued automatically when an engagement is opened.",
  content_usage: "Issued when your project enters service delivery.",
  monthly_report: "Generated from your activity for the month.",
  thank_you: "Issued when an engagement is completed.",
  market_research: "Prepared by your Buzmark consultant from research data.",
  brand_audit: "Prepared by your Buzmark consultant from audit findings.",
};

export type NoteSection = { heading?: string; text?: string };

export type NoteRow = {
  id: string;
  user_id: string;
  order_id: string | null;
  kind: string;
  doc_number: string;
  title: string;
  recipient: string | null;
  period: string | null;
  body: unknown;
  status: string;
  issued_at: string;
};

export function noteSections(note: NoteRow): NoteSection[] {
  return Array.isArray(note.body)
    ? (note.body as NoteSection[]).map((section) => ({
        ...section,
        heading: section.heading
          ? normalizeCompanyNameReferences(section.heading)
          : section.heading,
        text: section.text ? normalizeCompanyNameReferences(section.text) : section.text,
      }))
    : [];
}

/** Opens a printable / downloadable version styled like the Buzmark document set. */
export function printNote(note: NoteRow, client: string) {
  const rows = noteSections(note)
    .map(
      (s) => `<tr><th>${s.heading ?? ""}</th><td>${(s.text ?? "").replace(/</g, "&lt;")}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${note.doc_number}</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#16203a;margin:0;background:#fff}
    .sheet{max-width:820px;margin:0 auto;padding:48px}
    .topbar{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#5b6480;text-align:right}
    .head{display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #F26522;padding-bottom:18px;margin-top:10px}
    .brand-logo{display:block;width:94px;height:94px;object-fit:contain}
    h1{margin:0;font-size:26px;color:#1B2A4A;text-align:right}
    .num{margin:4px 0 0;text-align:right;color:#F26522;font-weight:700;font-size:13px}
    h2{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#1B2A4A;margin:28px 0 8px}
    table{width:100%;border-collapse:collapse}
    th,td{border:1px solid #e3e6ef;padding:11px 13px;font-size:13px;text-align:left;vertical-align:top}
    th{background:#f6f7fb;width:190px;text-transform:uppercase;font-size:11px;letter-spacing:.08em;color:#1B2A4A}
    .foot{margin-top:36px;border-top:1px solid #e3e6ef;padding-top:14px;text-align:center;font-size:11px;color:#5b6480}
    .tag{margin-top:26px;text-align:center;font-size:12px;font-weight:800;letter-spacing:.08em;color:#1B2A4A}
  </style></head><body><div class="sheet">
  <p class="topbar">${COMPANY_NAME}</p>
  <div class="head">
    <img class="brand-logo" src="${COMPANY_LOGO_PATH}" alt="${COMPANY_NAME} logo">
    <div>
      <h1>${(NOTE_LABELS[note.kind] ?? "Document").toUpperCase()}</h1>
      <p class="num">[${note.doc_number}]</p>
    </div>
  </div>

  <h2>Document information</h2>
  <table>
    <tr><th>Issued to</th><td>${client}</td></tr>
    <tr><th>Subject</th><td>${normalizeCompanyNameReferences(note.title)}</td></tr>
    <tr><th>Issue date</th><td>${formatDate(note.issued_at)}</td></tr>
    ${note.period ? `<tr><th>Period</th><td>${note.period}</td></tr>` : ""}
  </table>

  <h2>Details</h2>
  <table>${rows}</table>

  <p class="tag">SMART STRATEGIES. CREATIVE SOLUTIONS. REAL RESULTS.</p>
  <p class="foot">${COMPANY_NAME} · Ruiru, Nairobi, Kenya · 0705 242 144 · hello@buzmark.com</p>
  </div></body></html>`;

  const w = window.open("", "_blank", "width=900,height=760");
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
}
