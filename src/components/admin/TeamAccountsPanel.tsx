import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus, Users, Eye, EyeOff, Activity, UserX } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createStaffAccount, revokeStaffAccount } from "@/lib/team.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEPARTMENTS } from "./AccessRolesPanel";
import { formatDateTime } from "@/lib/brand";

type Client = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  department?: string | null;
};

const ROLE_LABELS: Record<string, string> = { admin: "Administrator", ceo: "CEO", staff: "Staff" };

/** Create individual staff accounts and see each member's workload and activity. */
export function TeamAccountsPanel({ clients }: { clients: Client[] }) {
  const qc = useQueryClient();
  const createAccount = useServerFn(createStaffAccount);
  const revokeAccount = useServerFn(revokeStaffAccount);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    department: "",
    role: "staff",
  });
  const [showPw, setShowPw] = useState(false);

  const rolesQ = useQuery({
    queryKey: ["all-user-roles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("user_id, role");
      if (error) throw error;
      return data ?? [];
    },
  });

  const activityQ = useQuery({
    queryKey: ["team-activity"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_logs")
        .select("user_id, action, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

  const workloadQ = useQuery({
    queryKey: ["team-workload"],
    queryFn: async () => {
      const [orders, bookings] = await Promise.all([
        supabase.from("orders").select("assigned_to, stage"),
        supabase.from("bookings").select("assigned_to, status"),
      ]);
      return { orders: orders.data ?? [], bookings: bookings.data ?? [] };
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.firstName.trim() || !form.email.trim() || form.password.length < 8)
        throw new Error("Enter a name, a valid email and a password of at least 8 characters");
      await createAccount({
        data: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim() || undefined,
          email: form.email.trim(),
          password: form.password,
          department: form.department.trim() || undefined,
          role: form.role as "staff" | "ceo" | "admin",
        },
      });
    },
    onSuccess: () => {
      toast.success("Team account created — share the email and password with them");
      setForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        department: "",
        role: "staff",
      });
      void qc.invalidateQueries({ queryKey: ["all-user-roles"] });
      void qc.invalidateQueries({ queryKey: ["admin-clients"] });
      void qc.invalidateQueries({ queryKey: ["clients"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const revoke = useMutation({
    mutationFn: async (userId: string) => {
      await revokeAccount({ data: { userId } });
    },
    onSuccess: () => {
      toast.success("Staff access revoked. Their work and activity history were retained.");
      void qc.invalidateQueries({ queryKey: ["all-user-roles"] });
      void qc.invalidateQueries({ queryKey: ["admin-team-roles"] });
      void qc.invalidateQueries({ queryKey: ["team-activity"] });
      void qc.invalidateQueries({ queryKey: ["team-workload"] });
      void qc.invalidateQueries({ queryKey: ["admin-orders"] });
      void qc.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const teamIds = new Set(
    (rolesQ.data ?? []).filter((r) => r.role !== "client").map((r) => r.user_id),
  );
  const team = clients.filter((c) => teamIds.has(c.id));

  function statsFor(userId: string) {
    const acts = (activityQ.data ?? []).filter((a) => a.user_id === userId);
    const orders = (workloadQ.data?.orders ?? []).filter((o) => o.assigned_to === userId);
    const bookings = (workloadQ.data?.bookings ?? []).filter((b) => b.assigned_to === userId);
    return {
      orders: orders.length,
      openOrders: orders.filter((o) => o.stage !== "completed").length,
      meetings: bookings.length,
      lastSeen: acts[0]?.created_at ?? null,
      actions: acts.length,
    };
  }

  return (
    <div className="space-y-4">
      <Card className="p-6 shadow-card">
        <div className="flex items-center gap-2">
          <UserPlus className="size-4 text-brand" />
          <h2 className="font-display text-base font-bold text-navy">Create a team account</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Each staff member gets their own email and password, so every action in the portal is tied
          to a named person.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            placeholder="First name"
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
          />
          <Input
            placeholder="Last name"
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
          />
          <Input
            type="email"
            placeholder="Email address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <div className="relative">
            <Input
              type={showPw ? "text" : "password"}
              placeholder="Password (min 8 characters)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="pr-10"
            />
            <button
              type="button"
              aria-label={showPw ? "Hide password" : "Show password"}
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <Input
            placeholder="Department (optional)"
            list="buzmark-departments"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
          <Select value={form.role} onValueChange={(role) => setForm({ ...form, role })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="staff">Staff</SelectItem>
              <SelectItem value="ceo">CEO</SelectItem>
              <SelectItem value="admin">Administrator</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <datalist id="buzmark-departments">
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        <Button
          variant="brand"
          className="mt-4"
          disabled={create.isPending}
          onClick={() => create.mutate()}
        >
          <UserPlus /> {create.isPending ? "Creating…" : "Create account"}
        </Button>
      </Card>

      <Card className="p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-brand" />
          <h2 className="font-display text-base font-bold text-navy">
            Team members ({team.length})
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Each person's assigned work and latest activity, for accountability. Revoke a staff
          member&apos;s access when they leave; their history is retained.
        </p>
        <div className="mt-3 divide-y divide-border">
          {team.map((m) => {
            const s = statsFor(m.id);
            const memberRoles = (rolesQ.data ?? [])
              .filter((r) => r.user_id === m.id)
              .map((r) => r.role);
            const role = memberRoles.includes("admin")
              ? "admin"
              : memberRoles.includes("ceo")
                ? "ceo"
                : "staff";
            return (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy">
                    {[m.first_name, m.last_name].filter(Boolean).join(" ") || "Unnamed"}{" "}
                    <Badge
                      variant="outline"
                      className="rounded-full border-brand/40 text-[10px] text-brand"
                    >
                      {ROLE_LABELS[role] ?? role}
                    </Badge>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.email}
                    {m.department ? ` · ${m.department}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span>
                    <strong className="text-navy">{s.openOrders}</strong> open orders ·{" "}
                    <strong className="text-navy">{s.meetings}</strong> meetings
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Activity className="size-3" />
                    {s.lastSeen ? `Last active ${formatDateTime(s.lastSeen)}` : "No activity yet"}
                  </span>
                  {role === "staff" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-destructive"
                      disabled={revoke.isPending}
                      onClick={() => {
                        if (
                          confirm(
                            `Revoke access for ${m.email ?? "this staff member"}? They will no longer be able to sign in, their assigned work will be unassigned, and their history will be kept.`,
                          )
                        ) {
                          revoke.mutate(m.id);
                        }
                      }}
                    >
                      <UserX /> Revoke access
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
          {!team.length && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No team members yet — create the first account above.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
