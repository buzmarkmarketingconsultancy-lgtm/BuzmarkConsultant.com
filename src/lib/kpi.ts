/** KPI catalogue for the CEO / admin / staff dashboard. `auto` metrics come from app data; manual entries override them. */
export type KpiFormat = "count" | "money" | "percent" | "rating";
export type KpiDef = {
  key: string;
  label: string;
  format: KpiFormat;
  auto?: boolean;
  hint?: string;
};

export const KPI_GROUPS: { title: string; metrics: KpiDef[] }[] = [
  {
    title: "Sales",
    metrics: [
      {
        key: "leads",
        label: "Leads",
        format: "count",
        auto: true,
        hint: "New meeting bookings and service requests",
      },
      { key: "qualified_leads", label: "Qualified leads", format: "count" },
      { key: "meetings", label: "Meetings", format: "count", auto: true },
      { key: "proposals", label: "Proposals", format: "count", auto: true },
      {
        key: "wins",
        label: "Wins",
        format: "count",
        auto: true,
        hint: "Orders with a payment received",
      },
      {
        key: "win_rate",
        label: "Win rate",
        format: "percent",
        auto: true,
        hint: "Wins ÷ proposals",
      },
      { key: "pipeline_value", label: "Pipeline value", format: "money", auto: true },
    ],
  },
  {
    title: "Revenue",
    metrics: [
      { key: "monthly_revenue", label: "Weekly revenue", format: "money", auto: true },
      { key: "gross_margin", label: "Gross margin", format: "percent" },
      { key: "recurring_revenue", label: "Recurring revenue", format: "money" },
      { key: "outstanding_invoices", label: "Outstanding invoices", format: "money", auto: true },
    ],
  },
  {
    title: "Clients",
    metrics: [
      { key: "new_clients", label: "New clients", format: "count", auto: true },
      { key: "active_clients", label: "Active clients", format: "count", auto: true },
      { key: "repeat_clients", label: "Repeat clients", format: "count", auto: true },
      { key: "retainers", label: "Retainers", format: "count" },
      {
        key: "client_satisfaction",
        label: "Client satisfaction",
        format: "rating",
        auto: true,
        hint: "Average review rating out of 5",
      },
      { key: "referrals", label: "Referrals", format: "count" },
    ],
  },
  {
    title: "Marketing",
    metrics: [
      { key: "website_visitors", label: "Website visitors", format: "count" },
      { key: "website_leads", label: "Leads from website", format: "count" },
      { key: "social_reach", label: "Social reach", format: "count" },
      { key: "engagement", label: "Engagement", format: "percent" },
      {
        key: "inbound_enquiries",
        label: "Inbound enquiries",
        format: "count",
        auto: true,
        hint: "Client messages received",
      },
      { key: "search_visibility", label: "Search visibility", format: "percent" },
    ],
  },
  {
    title: "Delivery",
    metrics: [
      { key: "projects_completed", label: "Projects completed", format: "count", auto: true },
      { key: "projects_delayed", label: "Projects delayed", format: "count", auto: true },
      { key: "client_issues", label: "Client issues", format: "count" },
      { key: "on_time_delivery", label: "On-time delivery", format: "percent", auto: true },
      {
        key: "project_profitability",
        label: "Profitability by project",
        format: "percent",
        hint: "Average margin across projects",
      },
    ],
  },
];

export function formatKpi(v: number | null | undefined, f: KpiFormat) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  if (f === "money") return `KES ${Math.round(v).toLocaleString("en-KE")}`;
  if (f === "percent") return `${Math.round(v * 10) / 10}%`;
  if (f === "rating") return `${v} / 5`;
  return Math.round(v).toLocaleString("en-KE");
}

export const monthStart = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

export const weekStart = (d = new Date()) => {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const mondayOffset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - mondayOffset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
