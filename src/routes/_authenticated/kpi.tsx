import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Pencil,
  RotateCcw,
  Sparkles,
  Loader2,
  Check,
  TrendingUp,
  Wallet,
  Users,
  Megaphone,
  Truck,
  Briefcase,
  ShieldCheck,
} from "lucide-react";
import { TeamShell, type ShellItem } from "@/components/site/TeamShell";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useRoles, useSession } from "@/hooks/use-auth";
import { SiteLayout } from "@/components/site/SiteLayout";
import { AnimatedWords } from "@/components/site/AnimatedWords";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { KPI_GROUPS, formatKpi, weekStart, type KpiDef } from "@/lib/kpi";
import { labelize } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/kpi")({
  head: () => ({
    meta: [
      { title: "KPI Dashboard | Buzmark Consultants" },
      {
        name: "description",
        content: "Weekly Buzmark KPIs: sales, revenue, clients, marketing and delivery.",
      },
      { property: "og:title", content: "Buzmark KPI Dashboard" },
      {
        property: "og:description",
        content: "Weekly sales, revenue, client, marketing and delivery KPIs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: KpiPage,
});

type Entry = { metric: string; value: number | null };

function lastWeeks(n: number) {
  const out: string[] = [];
  const d = new Date(`${weekStart()}T00:00:00`);
  for (let i = 0; i < n; i++) {
    const start = new Date(d);
    start.setDate(start.getDate() - i * 7);
    out.push(weekStart(start));
  }
  return out;
}
const weekLabel = (w: string) => {
  const start = new Date(w + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString("en-KE", { day: "numeric", month: "short" });
  return `${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`;
};

const fullToday = () =>
  new Date().toLocaleDateString("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const weekRange = (w: string) => {
  const start = new Date(w + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
  return `${fmt(start)} – ${fmt(end)} · 7 days`;
};

function KpiPage() {
  const { data: roles, isLoading } = useRoles();
  const { user } = useSession();
  const qc = useQueryClient();
  const weeks = useMemo(() => lastWeeks(12), []);
  const [week, setWeek] = useState(weeks[0]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const autoQ = useQuery({
    queryKey: ["kpi-auto", week],
    enabled: !!roles?.isTeam,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("kpi_auto", { _month: week });
      if (error) throw error;
      return (data ?? {}) as Record<string, unknown>;
    },
  });
  const entriesQ = useQuery({
    queryKey: ["kpi-entries", week],
    enabled: !!roles?.isTeam,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("kpi_entries")
        .select("metric, value")
        .eq("month", week);
      if (error) throw error;
      return (data ?? []) as Entry[];
    },
  });
  const staffQ = useQuery({
    queryKey: ["kpi-staff-breakdown", week, user?.id],
    enabled: !!roles?.isTeam,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("kpi_staff_breakdown", { _week: week });
      if (error?.code === "PGRST202") {
        throw new Error(
          "The staff KPI database function is not deployed yet. Apply the staff KPI migration, then reload the API schema.",
        );
      }
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async ({ metric, value }: { metric: string; value: number | null }) => {
      if (value === null) {
        const { error } = await supabase
          .from("kpi_entries")
          .delete()
          .eq("month", week)
          .eq("metric", metric);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("kpi_entries")
          .upsert(
            { month: week, metric, value, updated_by: user?.id },
            { onConflict: "month,metric" },
          );
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["kpi-entries", week] });
      setEditing(null);
      toast.success("KPI saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading)
    return (
      <SiteLayout>
        <div className="p-10">
          <Skeleton className="h-64 w-full" />
        </div>
      </SiteLayout>
    );
  if (!roles?.isTeam)
    return (
      <SiteLayout>
        <div className="mx-auto max-w-lg p-10 text-center">
          <p className="text-muted-foreground">The KPI dashboard is for the Buzmark team only.</p>
          <Button asChild variant="brand" className="mt-4">
            <Link to="/dashboard">Go to my dashboard</Link>
          </Button>
        </div>
      </SiteLayout>
    );

  const auto = autoQ.data ?? {};
  const manual = new Map(
    (entriesQ.data ?? []).map((e) => [e.metric, e.value === null ? null : Number(e.value)]),
  );
  const autoVal = (k: string): number | null => {
    if (k === "win_rate") {
      const w = Number(auto.wins ?? 0),
        p = Number(auto.proposals ?? 0);
      return p ? (100 * w) / p : null;
    }
    const v = auto[k];
    return v === null || v === undefined || typeof v === "object" ? null : Number(v);
  };
  const valueOf = (m: KpiDef) =>
    manual.has(m.key) ? manual.get(m.key)! : m.auto ? autoVal(m.key) : null;
  const staffRows = staffQ.data ?? [];
  const staffTotals = staffRows.reduce(
    (totals, row) => ({
      service_orders: totals.service_orders + row.service_orders,
      active_orders: totals.active_orders + row.active_orders,
      completed_orders: totals.completed_orders + row.completed_orders,
      meetings: totals.meetings + row.meetings,
      open_meetings: totals.open_meetings + row.open_meetings,
      pipeline_value: totals.pipeline_value + Number(row.pipeline_value),
      meeting_pipeline_value: totals.meeting_pipeline_value + Number(row.meeting_pipeline_value),
      weekly_revenue: totals.weekly_revenue + Number(row.weekly_revenue),
    }),
    {
      service_orders: 0,
      active_orders: 0,
      completed_orders: 0,
      meetings: 0,
      open_meetings: 0,
      pipeline_value: 0,
      meeting_pipeline_value: 0,
      weekly_revenue: 0,
    },
  );
  const byService = Object.entries((auto.revenue_by_service ?? {}) as Record<string, number>).map(
    ([name, value]) => ({ name: labelize(name), value: Number(value) }),
  );
  const roleName = roles.isCeo ? "CEO" : roles.isAdmin ? "Admin" : "Staff";

  const icons = [TrendingUp, Wallet, Users, Megaphone, Truck];
  const items: ShellItem[] = [
    ...KPI_GROUPS.map((g, i) => ({
      label: g.title,
      icon: icons[i] ?? BarChart3,
      href: `#kpi-${g.title.toLowerCase()}`,
    })),
    ...(roles.isStaff || roles.isAdmin
      ? [{ label: "My assigned work", icon: Briefcase, to: "/staff" as const }]
      : []),
    ...(roles.isAdmin
      ? [{ label: "Admin console", icon: ShieldCheck, to: "/admin" as const }]
      : []),
  ];

  return (
    <TeamShell
      title={`${roleName} dashboard`}
      variant={roles.isCeo || roles.isAdmin ? "ceo" : "staff"}
      items={items}
    >
      <section className="bg-gradient-navy py-12">
        <div className="mx-auto w-full max-w-[1700px] px-4 sm:px-6 xl:px-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">
            <BarChart3 className="size-3" /> {roleName} · KPI dashboard
          </p>
          <p className="mt-3 text-sm font-semibold text-brand/90">{fullToday()}</p>
          <h1 className="mt-4 text-3xl font-extrabold text-navy-foreground">
            <AnimatedWords
              segments={[{ text: "Buzmark" }, { text: "performance", accent: true }]}
            />
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <select
              value={week}
              onChange={(e) => {
                setWeek(e.target.value);
                setEditing(null);
              }}
              aria-label="Week"
              className="h-10 rounded-lg border border-navy-foreground/20 bg-navy-foreground/10 px-3 text-sm text-navy-foreground"
            >
              {weeks.map((w) => (
                <option key={w} value={w} className="text-foreground">
                  {weekLabel(w)}
                </option>
              ))}
            </select>
            <span className="inline-flex items-center rounded-full border border-navy-foreground/20 bg-navy-foreground/10 px-3 py-1 text-xs font-semibold text-navy-foreground">
              {weekRange(week)}
            </span>
            <p className="text-xs text-navy-foreground/60">
              <Sparkles className="mr-1 inline size-3 text-brand" /> Auto = counted from the portal.
              Click the pencil to type or correct any figure.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1700px] space-y-10 px-4 py-12 sm:px-6 xl:px-10">
        <Card className="overflow-hidden p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <Briefcase className="size-5 text-brand" />
            <div>
              <h2 className="font-display text-lg font-bold text-navy">
                {roles.isCeo || roles.isAdmin ? "Staff performance" : "My performance"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {roles.isCeo || roles.isAdmin
                  ? `Weekly assigned-work metrics by team member · ${weekRange(week)}`
                  : `Your assigned-work metrics · ${weekRange(week)}`}
              </p>
            </div>
          </div>
          {staffQ.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : staffQ.isError ? (
            <p className="text-sm text-destructive" role="alert">
              Could not load staff metrics: {staffQ.error.message}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-3">Staff member</th>
                    <th className="px-3 py-3">Service orders</th>
                    <th className="px-3 py-3">Active orders</th>
                    <th className="px-3 py-3">Completed orders</th>
                    <th className="px-3 py-3">Meetings</th>
                    <th className="px-3 py-3">Open meetings</th>
                    <th className="px-3 py-3">Service pipeline</th>
                    <th className="px-3 py-3">Meeting pipeline</th>
                    <th className="px-3 py-3">Weekly revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {staffRows.map((row) => (
                    <tr key={row.staff_id} className="border-b border-border/70 last:border-0">
                      <th className="px-3 py-3 font-semibold text-navy">
                        {row.staff_name}
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          {[row.role, row.department].filter(Boolean).join(" · ")}
                        </span>
                      </th>
                      <td className="px-3 py-3">{row.service_orders}</td>
                      <td className="px-3 py-3">{row.active_orders}</td>
                      <td className="px-3 py-3">{row.completed_orders}</td>
                      <td className="px-3 py-3">{row.meetings}</td>
                      <td className="px-3 py-3">{row.open_meetings}</td>
                      <td className="px-3 py-3">
                        {formatKpi(Number(row.pipeline_value), "money")}
                      </td>
                      <td className="px-3 py-3">
                        {formatKpi(Number(row.meeting_pipeline_value), "money")}
                      </td>
                      <td className="px-3 py-3">
                        {formatKpi(Number(row.weekly_revenue), "money")}
                      </td>
                    </tr>
                  ))}
                  {(roles.isCeo || roles.isAdmin) && (
                    <tr className="bg-secondary/60 font-bold text-navy">
                      <th className="px-3 py-3">Team total</th>
                      <td className="px-3 py-3">{staffTotals.service_orders}</td>
                      <td className="px-3 py-3">{staffTotals.active_orders}</td>
                      <td className="px-3 py-3">{staffTotals.completed_orders}</td>
                      <td className="px-3 py-3">{staffTotals.meetings}</td>
                      <td className="px-3 py-3">{staffTotals.open_meetings}</td>
                      <td className="px-3 py-3">
                        {formatKpi(staffTotals.pipeline_value, "money")}
                      </td>
                      <td className="px-3 py-3">
                        {formatKpi(staffTotals.meeting_pipeline_value, "money")}
                      </td>
                      <td className="px-3 py-3">
                        {formatKpi(staffTotals.weekly_revenue, "money")}
                      </td>
                    </tr>
                  )}
                  {!staffRows.length && (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                        No team members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        {KPI_GROUPS.map((g) => (
          <div key={g.title} id={`kpi-${g.title.toLowerCase()}`} className="scroll-mt-24">
            <h2 className="mb-4 font-display text-lg font-black uppercase tracking-wide text-navy">
              {g.title}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
              {g.metrics.map((m) => {
                const isManual = manual.has(m.key);
                const v = valueOf(m);
                return (
                  <Card key={m.key} className="group relative p-5 shadow-card">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {m.label}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${isManual ? "bg-brand/12 text-brand" : m.auto ? "bg-secondary text-navy" : "bg-muted text-muted-foreground"}`}
                      >
                        {isManual ? "Edited" : m.auto ? "Auto" : "Manual"}
                      </span>
                    </div>
                    {editing === m.key ? (
                      <form
                        className="mt-3 flex gap-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const n = draft.trim() === "" ? null : Number(draft);
                          if (n !== null && Number.isNaN(n)) return toast.error("Enter a number");
                          save.mutate({ metric: m.key, value: n });
                        }}
                      >
                        <Input
                          autoFocus
                          type="number"
                          step="any"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          className="h-9"
                          aria-label={m.label}
                        />
                        <Button
                          size="icon"
                          variant="brand"
                          className="size-9 shrink-0"
                          disabled={save.isPending}
                          aria-label="Save"
                        >
                          {save.isPending ? <Loader2 className="animate-spin" /> : <Check />}
                        </Button>
                      </form>
                    ) : (
                      <p className="mt-3 font-display text-2xl font-black text-navy">
                        {formatKpi(v, m.format)}
                      </p>
                    )}
                    {m.hint && <p className="mt-1 text-[11px] text-muted-foreground">{m.hint}</p>}
                    <div className="mt-3 flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                          setEditing(m.key);
                          setDraft(v === null ? "" : String(Math.round(v * 100) / 100));
                        }}
                      >
                        <Pencil className="size-3" /> Edit
                      </Button>
                      {isManual && m.auto && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => save.mutate({ metric: m.key, value: null })}
                        >
                          <RotateCcw className="size-3" /> Use auto
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
            {g.title === "Revenue" && (
              <Card className="mt-4 p-6 shadow-card">
                <h3 className="font-display text-base font-bold text-navy">Revenue by service</h3>
                <div className="mt-4 h-64">
                  {byService.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={byService}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={(v: number) => formatKpi(v, "money")} />
                        <Bar
                          dataKey="value"
                          name="Revenue"
                          fill="var(--brand)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="pt-10 text-center text-sm text-muted-foreground">
                      No payments recorded this week.
                    </p>
                  )}
                </div>
              </Card>
            )}
          </div>
        ))}
      </section>
    </TeamShell>
  );
}
