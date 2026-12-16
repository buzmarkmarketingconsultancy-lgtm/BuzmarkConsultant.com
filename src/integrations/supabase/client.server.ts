// Server-only Supabase client for trusted backend operations. Its key bypasses RLS.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function createSupabaseAdminClient() {
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
  const supabaseSecretKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    const missing = [
      ...(!supabaseUrl ? ["VITE_SUPABASE_URL (or SUPABASE_URL)"] : []),
      ...(!supabaseSecretKey ? ["SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)"] : []),
    ];
    const message = `Missing required server environment variable(s): ${missing.join(", ")}. Configure them in your server runtime.`;
    console.error(`[Supabase] ${message}`);
    throw new Error(message);
  }

  return createClient<Database>(supabaseUrl, supabaseSecretKey, {
    global: {
      fetch: createSupabaseFetch(supabaseSecretKey),
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

let cachedSupabaseAdmin: ReturnType<typeof createSupabaseAdminClient> | undefined;

export function getSupabaseAdminClient() {
  if (!cachedSupabaseAdmin) cachedSupabaseAdmin = createSupabaseAdminClient();
  return cachedSupabaseAdmin;
}
