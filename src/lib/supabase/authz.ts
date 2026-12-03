import "server-only";

import { createHash } from "node:crypto";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export type StoreRole = "admin" | "staff";

// Hash the owner's established addresses so the public repository does not expose them.
const OWNER_EMAIL_HASHES = new Set([
  "1eefea3a5339694dcc9a3f12e6226123c7c21d4c03fe71ba70d3ac72160146be",
  "0fad0247687a068c393665b53d40ed9a7ce0a9a8162a4a440a6a3911a3580371",
]);

export interface StorePrincipal {
  id: string;
  email: string | null;
  role: StoreRole;
}

/** Authentication is verified with Supabase Auth; role is read from the protected DB profile. */
export async function getStorePrincipal(): Promise<StorePrincipal | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: authData, error: authError } = await supabase.auth.getUser();
  const user = authData.user;
  if (authError || !user || !user.email
    || !OWNER_EMAIL_HASHES.has(createHash("sha256").update(user.email.trim().toLowerCase()).digest("hex"))) return null;

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    return null;
  }

  return { id: user.id, email: user.email ?? null, role: profile.role };
}
