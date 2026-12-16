import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, BarChart3, CalendarDays, ClipboardList, ShieldCheck } from "lucide-react";
import { TeamShell, type ShellItem } from "@/components/site/TeamShell";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useRoles, useSession } from "@/hooks/use-auth";
import { SiteLayout } from "@/components/site/SiteLayout";
import { AnimatedWords } from "@/components/site/AnimatedWords";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ORDER_STAGES,
  STAGE_LABELS,
  BOOKING_STATUSES,
  formatDate,
  formatMoney,
  labelize,
} from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/staff")({
  head: () => ({
    meta: [
      { title: "Staff Dashboard | Buzmark Consultants" },
      { name: "description", content: "Your assigned Buzmark orders and meetings in one place." },
      { property: "og:title", content: "Buzmark Staff Dashboard" },
      {
        property: "og:description",
        content: "Assigned orders, meetings and pipeline stages for Buzmark staff.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});

const sel = "h-9 rounded-lg border border-border bg-background px-2 text-sm";

function StaffPage() {
  const { user } = useSession();
  const { data: roles, isLoading } = useRoles();
  const qc = useQueryClient();

  const ordersQ = useQuery({
    queryKey: ["staff-orders", user?.id],
    enabled: !!user && !!roles?.isTeam,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, order_number, title, category, stage, status, amount, amount_paid, deadline, user_id",
        )
        .eq("assigned_to", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const bookingsQ = useQuery({
    queryKey: ["staff-bookings", user?.id],
    enabled: !!user && !!roles?.isTeam,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, service_category, booking_date, booking_time, status, company, description")
        .eq("assigned_to", user!.id)
        .order("booking_date", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const clientsQ = useQuery({
    queryKey: ["staff-client-names"],
    enabled: !!roles?.isTeam,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, first_name, last_name, company");
      return new Map(
        (data ?? []).map((p) => [
          p.id,
          p.company || [p.first_name, p.last_name].filter(Boolean).join(" ") || "Client",
        ]),
      );
    },
  });

  const updateOrder = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      const { error } = await supabase.from("orders").update({ stage }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff-orders"] });
      toast.success("Stage updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const updateBooking = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff-bookings"] });
      toast.success("Meeting updated");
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
          <p className="text-muted-foreground">This page is for Buzmark staff.</p>
          <Button asChild variant="brand" className="mt-4">
            <Link to="/dashboard">Go to my dashboard</Link>
          </Button>
        </div>
      </SiteLayout>
    );

  const orders = ordersQ.data ?? [];
  const bookings = bookingsQ.data ?? [];
  const names = clientsQ.data ?? new Map<string, string>();

  const items: ShellItem[] = [
    { label: "My orders", icon: ClipboardList, href: "#my-orders" },
    { label: "My meetings", icon: CalendarDays, href: "#my-meetings" },
    { label: "KPI dashboard", icon: BarChart3, to: "/kpi" },
    ...(roles.isAdmin
      ? [{ label: "Admin console", icon: ShieldCheck, to: "/admin" as const }]
      : []),
  ];

  return (
    <TeamShell title="Staff dashboard" variant="staff" items={items}>
      <section className="bg-gradient-navy py-12">
        <div className="mx-auto w-full max-w-[1700px] px-4 sm:px-6 xl:px-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">
            <Briefcase className="size-3" /> Staff dashboard
          </p>
          <h1 className="mt-4 text-3xl font-extrabold text-navy-foreground">
            <AnimatedWords segments={[{ text: "My" }, { text: "assigned work", accent: true }]} />
          </h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="brand">
              <Link to="/kpi">
                <BarChart3 /> KPI dashboard
              </Link>
            </Button>
            {roles.isAdmin && (
              <Button asChild variant="outline">
                <Link to="/admin">Admin console</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-[1700px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 xl:px-10">
        <div id="my-orders" className="scroll-mt-24">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-navy">
            <ClipboardList className="size-5 text-brand" /> Orders ({orders.length})
          </h2>
          <div className="space-y-3">
            {orders.length === 0 && (
              <Card className="p-6 text-sm text-muted-foreground">
                No orders assigned to you yet.
              </Card>
            )}
            {orders.map((o) => (
              <Card key={o.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {o.order_number} · {names.get(o.user_id) ?? "Client"}
                    </p>
                    <p className="font-semibold text-navy">{o.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {labelize(o.category)} · {formatMoney(Number(o.amount))} · paid{" "}
                      {formatMoney(Number(o.amount_paid))}
                      {o.deadline ? ` · due ${formatDate(o.deadline)}` : ""}
                    </p>
                  </div>
                  <select
                    className={sel}
                    value={o.stage}
                    aria-label="Stage"
                    onChange={(e) => updateOrder.mutate({ id: o.id, stage: e.target.value })}
                  >
                    {ORDER_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {STAGE_LABELS[s] ?? labelize(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </Card>
            ))}
          </div>
        </div>
        <div id="my-meetings" className="scroll-mt-24">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-navy">
            <CalendarDays className="size-5 text-brand" /> Meetings ({bookings.length})
          </h2>
          <div className="space-y-3">
            {bookings.length === 0 && (
              <Card className="p-6 text-sm text-muted-foreground">
                No meetings assigned to you yet.
              </Card>
            )}
            {bookings.map((b) => (
              <Card key={b.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy">{labelize(b.service_category)}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(b.booking_date)} at {b.booking_time}
                      {b.company ? ` · ${b.company}` : ""}
                    </p>
                    {b.description && (
                      <p className="mt-1 text-xs text-muted-foreground">{b.description}</p>
                    )}
                  </div>
                  <select
                    className={sel}
                    value={b.status}
                    aria-label="Meeting status"
                    onChange={(e) => updateBooking.mutate({ id: b.id, status: e.target.value })}
                  >
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {labelize(s)}
                      </option>
                    ))}
                  </select>
                </div>
                <Badge variant="secondary" className="mt-2">
                  {labelize(b.status)}
                </Badge>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </TeamShell>
  );
}
