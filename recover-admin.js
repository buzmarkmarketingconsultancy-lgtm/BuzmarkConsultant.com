#!/usr/bin/env node

/**
 * Admin Recovery Script
 * Creates a new admin user and assigns admin privileges
 * Usage: node recover-admin.js
 */

import "dotenv/config";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
  process.exit(1);
}

async function createAdminUser() {
  const email = "castrofidelatieno@gmail.com";
  const password = "Castrome12...";

  console.log("Creating admin user...");

  try {
    // Create the user using Supabase Auth Admin API
    const createResponse = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          first_name: "Castro",
          last_name: "Atieno",
        },
      }),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.text();
      console.error("Error creating user:", createResponse.status, errorData);
      process.exit(1);
    }

    const userData = await createResponse.json();
    console.log("User created successfully:", userData.id);

    // Try to assign admin role using REST API
    console.log("Attempting to assign admin role...");
    const roleResponse = await fetch(`${SUPABASE_URL}/rest/v1/user_roles`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        user_id: userData.id,
        role: "admin",
      }),
    });

    if (!roleResponse.ok) {
      const errorData = await roleResponse.text();
      console.error("Could not assign admin role automatically:", roleResponse.status, errorData);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("✅ User created successfully!");
      console.log("Email:", email);
      console.log("Password:", password);
      console.log("User ID:", userData.id);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("⚠️  DATABASE SETUP REQUIRED:");
      console.log("The database schema needs to be set up before assigning admin roles.");
      console.log("");
      console.log("STEP 1: Set up the database schema:");
      console.log("Go to Supabase Dashboard → SQL Editor and run:");
      console.log(`-- Create the app_role enum type`);
      console.log(`DO $$ BEGIN`);
      console.log(`  CREATE TYPE public.app_role AS ENUM ('admin','staff','client');`);
      console.log(`EXCEPTION`);
      console.log(`  WHEN duplicate_object THEN null;`);
      console.log(`END $$;`);
      console.log(``);
      console.log(`-- Create user_roles table`);
      console.log(`CREATE TABLE IF NOT EXISTS public.user_roles (`);
      console.log(`  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),`);
      console.log(`  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,`);
      console.log(`  role public.app_role NOT NULL,`);
      console.log(`  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),`);
      console.log(`  UNIQUE (user_id, role)`);
      console.log(`);`);
      console.log(``);
      console.log(`-- Grant permissions`);
      console.log(`GRANT SELECT ON public.user_roles TO authenticated;`);
      console.log(`GRANT ALL ON public.user_roles TO service_role;`);
      console.log(`ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;`);
      console.log(``);
      console.log(`-- Create helper function`);
      console.log(
        `CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)`,
      );
      console.log(
        `RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$`,
      );
      console.log(
        `  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);`,
      );
      console.log(`$$;`);
      console.log(``);
      console.log(`-- Create policy`);
      console.log(`DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;`);
      console.log(
        `CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated`,
      );
      console.log(`USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));`);
      console.log(``);
      console.log("STEP 2: Assign admin role:");
      console.log(
        `INSERT INTO public.user_roles (user_id, role) VALUES ('${userData.id}', 'admin');`,
      );
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    } else {
      console.log("✅ Admin user created successfully!");
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("Email:", email);
      console.log("Password:", password);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("⚠️  Please change this password after first login!");
    }
  } catch (error) {
    console.error("Unexpected error:", error);
    process.exit(1);
  }
}

createAdminUser();
