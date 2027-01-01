import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Creates an individual staff account (email + password) so every team member
 * signs in with their own credentials. Admin-only.
 */
export const createStaffAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        firstName: z.string().trim().min(1).max(60),
        lastName: z.string().trim().max(60).optional(),
        email: z.string().trim().email().max(120),
        password: z.string().min(8).max(72),
        department: z.string().trim().max(80).optional(),
        role: z.enum(["staff", "ceo", "admin"]).default("staff"),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Only administrators can create team accounts");

    const { getSupabaseAdminClient } = await import("@/integrations/supabase/client.server");
    const supabaseAdmin = getSupabaseAdminClient();
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { first_name: data.firstName, last_name: data.lastName ?? "" },
    });
    if (error) throw new Error(error.message);
    const userId = created.user?.id;
    if (!userId) throw new Error("Account could not be created");

    await supabaseAdmin
      .from("profiles")
      .update({
        first_name: data.firstName,
        last_name: data.lastName ?? null,
        email: data.email,
        department: data.department || null,
      })
      .eq("id", userId);

    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: data.role });
    if (roleErr) throw new Error(roleErr.message);

    await supabaseAdmin.from("activity_logs").insert({
      user_id: context.userId,
      action: "staff_account_created",
      detail: `Created ${data.role} account for ${data.email}`,
    });

    return { ok: true, userId };
  });

/** Revoke a staff member's sign-in and team access while preserving their history. */
export const revokeStaffAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ userId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleCheckError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleCheckError) throw new Error(roleCheckError.message);
    if (!isAdmin) throw new Error("Only administrators can revoke team access");

    const { getSupabaseAdminClient } = await import("@/integrations/supabase/client.server");
    const supabaseAdmin = getSupabaseAdminClient();
    const { data: targetRoles, error: targetRolesError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId);
    if (targetRolesError) throw new Error(targetRolesError.message);
    const roles = (targetRoles ?? []).map(({ role }) => role);
    if (!roles.includes("staff"))
      throw new Error("The selected account is not an active staff account");
    if (roles.includes("admin") || roles.includes("ceo")) {
      throw new Error("Administrator and CEO access must be changed from Access Roles.");
    }

    const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: "876000h",
    });
    if (banError) throw new Error(banError.message);

    const { error: removeRolesError } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", data.userId);
    if (removeRolesError) throw new Error(removeRolesError.message);

    const { error: ordersError } = await supabaseAdmin
      .from("orders")
      .update({ assigned_to: null })
      .eq("assigned_to", data.userId);
    if (ordersError) throw new Error(ordersError.message);

    const { error: bookingsError } = await supabaseAdmin
      .from("bookings")
      .update({ assigned_to: null })
      .eq("assigned_to", data.userId);
    if (bookingsError) throw new Error(bookingsError.message);

    const { error: auditError } = await supabaseAdmin.from("activity_logs").insert({
      user_id: context.userId,
      action: "team_access_revoked",
      detail: `Revoked staff account ${data.userId}`,
    });
    if (auditError) {
      throw new Error(
        `Staff access was revoked, but the audit entry could not be saved: ${auditError.message}`,
      );
    }

    return { ok: true };
  });
