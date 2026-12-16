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
