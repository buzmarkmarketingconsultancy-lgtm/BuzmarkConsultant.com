import { jsPDF } from "jspdf";
import autoTable, { type RowInput } from "jspdf-autotable";
import { AGREEMENT_CLAUSES } from "@/lib/agreement-clauses";
import { COMPANY_NAME, normalizeCompanyNameReferences } from "@/lib/brand";

export type DocumentData = {
  id: string;
  order_id: string;
  user_id: string;
  kind: string;
  doc_number: string;
  title: string;
  summary: string | null;
  line_items: unknown;
  subtotal: number;
  amount_paid: number;
  terms: string | null;
  status: string;
  issued_at: string;
  edited?: boolean;
};
export type DocumentLine = {
  description?: string;
  category?: string;
  quantity?: number;
  amount?: number;
  deliverables?: string;
  business_value?: string;
};
export type DocumentContext = {
  recipient: string;
  contact: string;
  email: string;
  phone: string;
  address?: string;
  project: string;
  orderNumber: string;
  need: string;
  deadline: string | null;
  depositPercent: number;
  depositAmount: number;
  paymentDetails: string;
  accountName: string;
  logoData: Uint8Array;
  items?: DocumentLine[];
};
export type DocumentPalette = {
  navy: string;
  orange: string;
  muted: string;
  ink: string;
  paper: string;
};

const money = (n: number) =>
  `KES ${Number(n || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const date = (s: string) => new Date(s).toLocaleDateString("en-GB", { timeZone: "Africa/Nairobi" });
const clean = (s: string) => {
  let value = "";
  for (const character of s) {
    value += character.charCodeAt(0) <= 0x1f ? " " : character;
  }
  return normalizeCompanyNameReferences(value)
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2019/g, "'");
};

/** Shared, browser-safe PDF renderer. Values come from saved orders, never an uploaded static PDF. */
export function buildOrderDocumentPdf(
  doc: DocumentData,
  context: DocumentContext,
  palette: DocumentPalette,
) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const left = 16,
    width = 178,
    bottom = 274;
  let y = 33;
  const lines: DocumentLine[] = Array.isArray(doc.line_items) ? doc.line_items : [];
  const items = lines.length
    ? lines
    : [{ description: context.project, quantity: 1, amount: doc.subtotal }];
  const total = Math.max(0, Number(doc.subtotal) || 0);
  const paid = Math.max(0, Number(doc.amount_paid) || 0);
  const balance = Math.max(0, total - paid);

  pdf.setProperties({
    title: `${doc.kind === "invoice" ? "Invoice" : doc.kind === "agreement" ? "Client Agreement" : "Proposal"} ${doc.doc_number}`,
    author: COMPANY_NAME,
    subject: context.project,
  });
  function font(size = 10, bold = false, color = palette.ink) {
    pdf.setFont("times", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  }
  function ensure(height: number) {
    if (y + height > bottom) {
      pdf.addPage();
      y = 33;
    }
  }
  function text(value: string, size = 10, bold = false, color = palette.ink) {
    font(size, bold, color);
    const wrapped = pdf.splitTextToSize(clean(value), width) as string[];
    for (const line of wrapped) {
      ensure(5);
      pdf.text(line, left, y + 4);
      y += 5;
    }
    y += 2;
  }
  function center(value: string, size = 10, bold = false, color = palette.ink) {
    font(size, bold, color);
    const wrapped = pdf.splitTextToSize(clean(value), width) as string[];
    for (const line of wrapped) {
      ensure(5);
      pdf.text(line, 105, y + 4, { align: "center" });
      y += 5;
    }
    y += 2;
  }
  function heading(title: string) {
    ensure(14);
    y += 3;
    text(title, 10.5, true, palette.navy);
  }
  function bar(title: string, orange = false) {
    ensure(19);
    pdf.setFillColor(orange ? palette.orange : palette.navy);
    pdf.rect(left, y, width, 8, "F");
    font(11, true, palette.paper);
    pdf.text(title, left + 2, y + 5.4);
    y += 8;
  }
  function table(head: string[], body: RowInput[], orange = false, widths?: number[]) {
    autoTable(pdf, {
      startY: y,
      margin: { left, right: left, top: 33, bottom: 23 },
      theme: "plain",
      head: [head],
      body,
      styles: {
        font: "times",
        fontSize: 9,
        textColor: palette.muted,
        cellPadding: { top: 1.6, bottom: 1.6, left: 2, right: 2 },
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: orange ? palette.orange : palette.navy,
        textColor: palette.paper,
        fontStyle: "bold",
        fontSize: 9,
      },
      columnStyles: widths
        ? Object.fromEntries(widths.map((cellWidth, i) => [i, { cellWidth }]))
        : {},
      rowPageBreak: "avoid",
    });
    const end = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    y = (end ?? y) + 3;
  }
  const amountOf = (item: DocumentLine) => Number(item.amount) || 0;
  const qtyOf = (item: DocumentLine) => Math.max(1, Number(item.quantity) || 1);

  if (doc.kind === "invoice") {
    const headerHeight = 25;
    pdf.setFillColor(palette.navy);
    pdf.rect(left, y, width / 2, headerHeight, "F");
    pdf.setFillColor(palette.orange);
    pdf.rect(left + width / 2, y, width / 2, headerHeight, "F");
    font(16, true, palette.paper);
    pdf.text(["BUZMARK", "MANAGEMENT", "CONSULTANTS"], left + 2, y + 7);
    const number = pdf.splitTextToSize(`[${doc.doc_number}]`, width / 2 - 5) as string[];
    pdf.text("INVOICE", left + width / 2 + 2, y + 7);
    font(13, true, palette.paper);
    pdf.text(number, left + width / 2 + 2, y + 14);
    y += headerHeight;
    bar("BILLING INFORMATION");
    table(
      ["FIELD", "DETAIL", "FIELD", "DETAIL"],
      [
        ["Bill To", context.recipient, "Invoice Date", date(doc.issued_at)],
        ["Contact", context.phone || context.contact, "Due Date", "As agreed"],
        ["Email", context.email || "Not provided", "Project", context.project],
        ["Address", context.address || "Not provided", "Payment Terms", "As agreed"],
      ],
      false,
      [30, 59, 30, 59],
    );
    bar("INVOICE DETAILS");
    table(
      ["DESCRIPTION", "QTY", "UNIT PRICE", "TAX / VAT", "AMOUNT"],
      items.map((item) => [
        item.description || context.project,
        String(qtyOf(item)),
        money(amountOf(item) / qtyOf(item)),
        money(0),
        money(amountOf(item)),
      ]),
      false,
      [65, 13, 34, 27, 39],
    );
    table(
      ["SUMMARY", "AMOUNT"],
      [
        ["Subtotal", money(total)],
        ["Discount", money(0)],
        ["Tax / VAT", money(0)],
        ["TOTAL", money(total)],
        ["Amount Paid", money(paid)],
        ["TOTAL DUE", money(balance)],
      ],
      true,
      [89, 89],
    );
    bar("PAYMENT INFORMATION");
    table(
      ["FIELD", "DETAIL"],
      [
        ["Payment Method", "Bank / M-Pesa"],
        ["Account / Till / Paybill", context.paymentDetails],
        ["Account Name", context.accountName],
        ["Reference", `${doc.doc_number} / ${context.orderNumber}`],
      ],
      false,
      [60, 118],
    );
    bar("NOTES");
    text(
      `Thank you for choosing ${COMPANY_NAME}. Please quote the invoice number when making payment. For questions: +254705242144 | hello@buzmark.com`,
    );
    if (doc.terms) text(doc.terms, 9);
    ensure(10);
    font(10, true, palette.orange);
    pdf.text("SMART STRATEGIES. CREATIVE SOLUTIONS. REAL RESULTS.", 105, y + 4, {
      align: "center",
    });
  } else if (doc.kind === "proposal") {
    text("MARKETING & CONSULTING PROPOSAL", 20, true, palette.navy);
    text(COMPANY_NAME.toUpperCase(), 11);
    text(`Prepared for: ${context.recipient}`, 11);
    table(
      ["FIELD", "DETAIL"],
      [
        ["Proposal No.", doc.doc_number],
        ["Date", date(doc.issued_at)],
        ["Validity", "30 days"],
        ["Contact Person", context.contact],
      ],
      false,
      [70, 108],
    );
    bar("1. EXECUTIVE SUMMARY");
    text(
      doc.edited && doc.summary
        ? doc.summary
        : `${COMPANY_NAME} proposes to help ${context.recipient} strengthen brand visibility, engage the right audience and achieve measurable growth through ${context.project}, strategic marketing, creative communication and professional consulting.`,
    );
    bar("2. CLIENT NEED");
    text(
      context.need ||
        `Scope, priorities, target audience and desired outcomes for ${context.project} will be confirmed with ${context.recipient} during discovery.`,
    );
    bar("3. PROPOSED SERVICES");
    table(
      ["SERVICE", "DELIVERABLES", "BUSINESS VALUE"],
      items.map((item) => {
        const scope = serviceScope(item.category ?? "");
        return [
          item.description || context.project,
          item.deliverables || scope[0],
          item.business_value || scope[1],
        ];
      }),
      false,
      [59, 65, 54],
    );
    bar("4. OBJECTIVES & EXPECTED RESULTS");
    for (const objective of [
      "Increase brand visibility and audience reach.",
      "Strengthen customer engagement and credibility.",
      "Generate qualified leads and conversion opportunities.",
      "Deliver consistent professional communication.",
      "Track performance and optimize results.",
    ])
      text(`- ${objective}`);
    bar("5. WORK PLAN");
    table(
      ["PHASE", "ACTIVITY", "OUTPUT", "TIMELINE"],
      [
        [
          "01",
          "Discovery & Strategy",
          "Brief, audit and strategy",
          "After engagement confirmation",
        ],
        ["02", "Creative Development", "Content / designs / setup", "As agreed after discovery"],
        [
          "03",
          "Implementation",
          "Campaign / service delivery",
          context.deadline ? `Target: ${date(context.deadline)}` : "To be agreed",
        ],
        ["04", "Reporting", "Report and recommendations", "After delivery"],
      ],
      false,
      [16, 55, 59, 48],
    );
    // The reference separates investment and acceptance onto page two.
    if (pdf.getNumberOfPages() === 1) {
      pdf.addPage();
      y = 33;
    }
    bar("6. INVESTMENT");
    table(
      ["ITEM / PACKAGE", "QTY", "FEE (KES)"],
      [
        ...items.map((item) => [
          item.description || context.project,
          String(qtyOf(item)),
          total > 0 ? money(amountOf(item)) : "To be quoted",
        ]),
        ["TOTAL", "", total > 0 ? money(total) : "To be quoted"],
      ],
      true,
      [100, 20, 58],
    );
    bar("7. TERMS & ACCEPTANCE");
    text(
      doc.terms ||
        `Payment: ${context.depositPercent}% deposit confirms the engagement; the balance is due before completion. Work outside the agreed scope is quoted separately. Proposal validity: 30 days.`,
    );
    table(
      ["APPROVAL", "DETAIL"],
      [
        ["Client / Organization", context.recipient],
        ["Authorized Signature / Date", "________________________________"],
        ["Buzmark Representative", "________________________________"],
      ],
      false,
      [89, 89],
    );
  } else {
    center("CLIENT SERVICE AGREEMENT", 19, true, palette.navy);
    center(COMPANY_NAME.toUpperCase(), 11, true, palette.orange);
    center("Professional | Creative | Results-Focused", 9, false, palette.muted);
    table(
      ["AGREEMENT DETAILS", "", "CLIENT DETAILS", ""],
      [
        ["Agreement No.", doc.doc_number, "Date", date(doc.issued_at)],
        ["Client / Organization", context.recipient, "Contact Person", context.contact],
        ["Email", context.email || "Not provided", "Phone", context.phone || "Not provided"],
        ["Service / Project", context.project, "Order No.", context.orderNumber],
      ],
      false,
      [31, 58, 31, 58],
    );
    text(
      `This Client Service Agreement is made between ${COMPANY_NAME} and ${context.recipient} for the service or services listed in Schedule A.`,
      9,
    );

    AGREEMENT_CLAUSES.forEach((clause, index) => {
      bar(`${index + 1}. ${clause.title}`);
      text(clause.body, 9);
    });

    table(
      [`FOR ${COMPANY_NAME.toUpperCase()}`, "FOR THE CLIENT"],
      [
        ["Name: ______________________________", `Client / Company: ${context.recipient}`],
        ["Position: ___________________________", "Representative: __________________________"],
        ["Signature: __________________________", "Signature: _______________________________"],
        ["Date: _______________________________", "Date: ____________________________________"],
      ],
      false,
      [89, 89],
    );

    pdf.addPage();
    y = 33;
    center("SCHEDULE A", 16, true, palette.navy);
    center("PROJECT STATEMENT OF WORK / QUOTATION", 11, true, palette.orange);
    text(
      "This schedule records the services selected by the Client and forms part of the Client Service Agreement.",
      9,
    );
    const schedule = buildAgreementSchedule(items, context.project, total);
    table(
      ["SERVICE / PROJECT", "DELIVERABLES / SCOPE", "FEE"],
      schedule.map((item) => [
        item.service,
        item.deliverables,
        item.fee > 0 ? money(item.fee) : "To be quoted",
      ]),
      false,
      [53, 89, 36],
    );
    const depositDue =
      total > 0
        ? Math.min(
            total,
            context.depositAmount > 0
              ? context.depositAmount
              : Math.round((total * context.depositPercent) / 100),
          )
        : 0;
    table(
      ["SCHEDULE ITEM", "DETAIL", "SCHEDULE ITEM", "DETAIL"],
      [
        [
          "Start Date",
          "After deposit and required materials",
          "Expected Completion",
          context.deadline ? date(context.deadline) : "To be agreed",
        ],
        [
          "Total Fee",
          total > 0 ? money(total) : "As quoted",
          "Deposit / Initial Payment",
          depositDue > 0 ? money(depositDue) : "As quoted",
        ],
        [
          "Balance",
          total > 0 ? money(Math.max(0, total - depositDue)) : "As quoted",
          "Payment Deadline",
          "As agreed in the invoice / payment schedule",
        ],
        [
          "Included Revision Rounds",
          "As stated in the approved proposal / SOW",
          "Order Reference",
          context.orderNumber,
        ],
      ],
      false,
      [31, 58, 31, 58],
    );
    bar("ADDITIONAL TERMS / EXCLUSIONS");
    text(
      doc.terms ||
        "Third-party costs such as advertising spend, domains, hosting, software, printing, transport or venue costs are excluded unless expressly included in the approved quotation or SOW.",
      9,
    );
    bar("APPROVAL");
    text(
      "The Client confirms that the scope, deliverables, fees and timelines above are approved and form part of the Client Service Agreement.",
      9,
    );
    table(
      [`${COMPANY_NAME.toUpperCase()} REPRESENTATIVE`, "CLIENT REPRESENTATIVE"],
      [
        ["Name: __________________________", `Name: ${context.recipient}`],
        ["Signature / Date: __________________", "Signature / Date: __________________"],
      ],
      false,
      [89, 89],
    );
  }

  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    pdf.addImage(context.logoData, "JPEG", left, 5, 23, 23);
    font(8, true, palette.navy);
    pdf.text(doc.kind.toUpperCase(), left + width, 13, { align: "right" });
    font(7, false, palette.muted);
    pdf.text(doc.doc_number, left + width, 19, { align: "right" });
    pdf.setFontSize(7);
    pdf.text(
      "Creating. Engaging. Converting. Growing. | +254705242144 | hello@buzmark.com",
      105,
      286,
      { align: "center" },
    );
    pdf.text(`${p} / ${pages}`, 194, 291, { align: "right" });
  }
  return pdf;
}

function serviceScope(category: string): [string, string] {
  const scopes: Record<string, [string, string]> = {
    Marketing: [
      "Strategy, content, publishing, community management and reporting",
      "Visibility, engagement and leads",
    ],
    Branding: ["Identity, campaigns, graphics and marketing materials", "Strong, consistent brand"],
    Website: ["Business website and basic SEO setup", "Credibility and lead generation"],
    "Event & MC": [
      "Planning, facilitation and professional hosting",
      "Memorable, organized experiences",
    ],
    "Team Building": ["Team activities, facilitation and feedback", "Stronger teamwork"],
    Training: ["Training sessions, materials and evaluation", "Stronger staff capability"],
    Consulting: [
      "Discovery, analysis, recommendations and action plan",
      "Clear priorities and informed decisions",
    ],
    Photography: [
      "Shoot planning, photography and edited images",
      "Professional visual communication",
    ],
    Videography: ["Production planning, filming and edited video", "Engaging brand storytelling"],
  };
  return (
    scopes[category] ?? [
      "Deliverables confirmed in the agreed project scope",
      "Outcomes agreed during discovery",
    ]
  );
}

export type AgreementScheduleLine = { service: string; deliverables: string; fee: number };

export function buildAgreementSchedule(
  lines: DocumentLine[],
  project: string,
  total: number,
): AgreementScheduleLine[] {
  const selectedLines = lines.length
    ? lines
    : [{ description: project, quantity: 1, amount: total }];
  return selectedLines.map((item) => {
    const category = item.category?.trim() ?? "";
    const description = item.description?.trim() || project;
    const [scope] = serviceScope(category);
    return {
      service: category ? `${category}: ${description}` : description,
      deliverables: item.deliverables?.trim() || scope,
      fee: Math.max(0, Number(item.amount) || 0),
    };
  });
}
