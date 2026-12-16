import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, PieChart as PieIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = ["#F26522", "#1B2A4A", "#5b6480", "#f0a675"];
const label = (t: string) =>
  t === "business"
    ? "Business / company"
    : t === "organization"
      ? "Organization"
      : "Individual person";

/** Charts who is signing in — businesses versus individual people. */
export function LoginReportsPanel() {
  const q = useQuery({
    queryKey: ["admin-login-reports"],
    queryFn: async () => {
      const [{ data: logs, error: le }, { data: profiles, error: pe }] = await Promise.all([
        supabase
          .from("activity_logs")
          .select("id, user_id, client_type, created_at")
          .eq("action", "sign_in")
          .order("created_at", { ascending: false })
          .limit(1000),
        supabase.from("profiles").select("id, company, client_type"),
      ]);
      if (le) throw le;
      if (pe) throw pe;
      const typeOf = new Map(
        (profiles ?? []).map((p) => [
          p.id,
          p.client_type ?? (p.company ? "business" : "individual"),
        ]),
      );
      const totals = new Map<string, number>();
      const monthly = new Map<
        string,
        { month: string; business: number; individual: number; organization: number }
      >();
      for (const l of logs ?? []) {
        const t = l.client_type ?? typeOf.get(l.user_id ?? "") ?? "individual";
        totals.set(t, (totals.get(t) ?? 0) + 1);
        const key = new Date(l.created_at).toLocaleDateString("en-KE", {
          month: "short",
          year: "2-digit",
        });
        const row = monthly.get(key) ?? { month: key, business: 0, individual: 0, organization: 0 };
        if (t === "business") row.business += 1;
        else if (t === "organization") row.organization += 1;
        else row.individual += 1;
        monthly.set(key, row);
      }
      const registered = new Map<string, number>();
      for (const t of typeOf.values()) registered.set(t, (registered.get(t) ?? 0) + 1);
      return {
        pie: [...totals].map(([name, value]) => ({ name: label(name), value })),
        bars: [...monthly.values()].reverse(),
        registered: [...registered].map(([name, value]) => ({ name: label(name), value })),
        total: logs?.length ?? 0,
      };
    },
  });

  if (q.isLoading) return <Skeleton className="h-72 w-full rounded-2xl" />;
  const data = q.data;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-6 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy">
          <PieIcon className="size-4 text-brand" /> Sign-ins by client type
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {data?.total ?? 0} recorded sign-in{data?.total === 1 ? "" : "s"}.
        </p>
        <div className="mt-4 h-64">
          {data?.pie.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.pie} dataKey="value" nameKey="name" outerRadius={90} label>
                  {data.pie.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="pt-10 text-center text-sm text-muted-foreground">No sign-ins yet.</p>
          )}
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy">
          <BarChart3 className="size-4 text-brand" /> Monthly sign-in trend
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">Businesses versus individual people.</p>
        <div className="mt-4 h-64">
          {data?.bars.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.bars}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ef" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="business" name="Business" fill="#1B2A4A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="individual" name="Individual" fill="#F26522" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="organization"
                  name="Organization"
                  fill="#5b6480"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="pt-10 text-center text-sm text-muted-foreground">No activity yet.</p>
          )}
        </div>
      </Card>

      <Card className="p-6 shadow-card lg:col-span-2">
        <h2 className="font-display text-base font-bold text-navy">Registered accounts</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(data?.registered ?? []).map((r) => (
            <div key={r.name} className="rounded-xl border border-border p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{r.name}</p>
              <p className="font-display text-2xl font-black text-navy">{r.value}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
