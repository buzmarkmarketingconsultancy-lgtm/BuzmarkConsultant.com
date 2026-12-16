import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { formatDate, labelize } from "@/lib/brand";

const sel = "h-9 w-full rounded-lg border border-border bg-background px-2 text-sm";

/** Admin assigns staff members to orders and meetings; staff then see them on their dashboard. */
export function AssignmentsPanel() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-assignments"],
    queryFn: async () => {
      const [roles, profiles, orders, bookings] = await Promise.all([
        supabase.from("user_roles").select("user_id, role").in("role", ["staff", "admin", "ceo"]),
        supabase.from("profiles").select("id, first_name, last_name, email, department"),
        supabase
          .from("orders")
          .select("id, order_number, title, stage, assigned_to")
          .neq("stage", "completed")
          .order("created_at", { ascending: false }),
        supabase
          .from("bookings")
          .select("id, service_category, booking_date, booking_time, status, assigned_to")
          .order("booking_date", { ascending: false })
          .limit(100),
      ]);
      for (const r of [roles, profiles, orders, bookings]) if (r.error) throw r.error;
      const ids = new Set((roles.data ?? []).map((r) => r.user_id));
      const team = (profiles.data ?? [])
        .filter((p) => ids.has(p.id))
        .map((p) => ({
          id: p.id,
          name: [p.first_name, p.last_name].filter(Boolean).join(" ") || p.email || "Team member",
          dept: p.department,
        }));
      return { team, orders: orders.data ?? [], bookings: bookings.data ?? [] };
    },
  });

  const assign = useMutation({
    mutationFn: async ({
      table,
      id,
      to,
    }: {
      table: "orders" | "bookings";
      id: string;
      to: string | null;
    }) => {
      const { error } = await supabase.from(table).update({ assigned_to: to }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-assignments"] });
      toast.success("Assignment saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const team = q.data?.team ?? [];
  const picker = (table: "orders" | "bookings", id: string, value: string | null) => (
    <select
      className={sel}
      value={value ?? ""}
      aria-label="Assign to"
      onChange={(e) => assign.mutate({ table, id, to: e.target.value || null })}
    >
      <option value="">Unassigned</option>
      {team.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
          {t.dept ? ` · ${t.dept}` : ""}
        </option>
      ))}
    </select>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-navy">Open orders</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          Give staff the role "staff" under Access & roles to see them here.
        </p>
        <div className="space-y-3">
          {(q.data?.orders ?? []).map((o) => (
            <div
              key={o.id}
              className="grid items-center gap-2 rounded-xl border border-border p-3 sm:grid-cols-2"
            >
              <div>
                <p className="text-xs text-muted-foreground">
                  {o.order_number} · {labelize(o.stage)}
                </p>
                <p className="text-sm font-semibold text-navy">{o.title}</p>
              </div>
              {picker("orders", o.id, o.assigned_to)}
            </div>
          ))}
          {!q.data?.orders.length && (
            <p className="text-sm text-muted-foreground">No open orders.</p>
          )}
        </div>
      </Card>
      <Card className="p-6">
        <h3 className="mb-4 font-display text-base font-bold text-navy">Meetings</h3>
        <div className="space-y-3">
          {(q.data?.bookings ?? []).map((b) => (
            <div
              key={b.id}
              className="grid items-center gap-2 rounded-xl border border-border p-3 sm:grid-cols-2"
            >
              <div>
                <p className="text-xs text-muted-foreground">
                  {formatDate(b.booking_date)} · {b.booking_time}
                </p>
                <p className="text-sm font-semibold text-navy">{labelize(b.service_category)}</p>
              </div>
              {picker("bookings", b.id, b.assigned_to)}
            </div>
          ))}
          {!q.data?.bookings.length && (
            <p className="text-sm text-muted-foreground">No meetings yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
