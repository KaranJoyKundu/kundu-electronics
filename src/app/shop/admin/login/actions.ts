"use server";

import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { consumeIdentifierRateLimit } from "@/lib/security/request";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface AdminLoginState {
  message: string;
  submitted: boolean;
  email?: string;
}

const OWNER_EMAIL_HASHES = new Set([
  "0fad0247687a068c393665b53d40ed9a7ce0a9a8162a4a440a6a3911a3580371",
]);

function isProvisionedOwnerEmail(email: string): boolean {
  return OWNER_EMAIL_HASHES.has(createHash("sha256").update(email).digest("hex"));
}

function readEmail(formData: FormData): string {
  const rawEmail = formData.get("email");
  return typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
}

async function checkRateLimits(email: string, action: "request" | "verify") {
  const requestHeaders = await headers();
  const realIp = requestHeaders.get("x-real-ip")?.trim();
  const forwardedLastHop = requestHeaders.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean).at(-1);
  const candidate = realIp || forwardedLastHop || (process.env.NODE_ENV === "development" ? "local-development" : null);
  // Server Actions may not expose x-real-ip on every Vercel path. The owner-email
  // limiter remains active if no edge IP is available; use a bounded shared bucket
  // instead of making the legitimate owner sign-in unavailable.
  const address = candidate && candidate.length <= 64 && /^[0-9a-fA-F:.]+$/.test(candidate)
    ? candidate.toLowerCase()
    : "unknown-proxy";

  const [emailLimit, addressLimit] = await Promise.all([
    consumeIdentifierRateLimit(`admin-login-${action}-email`, email, 900, action === "request" ? 5 : 10),
    consumeIdentifierRateLimit(`admin-login-${action}-ip`, address, 900, action === "request" ? 20 : 30),
  ]);

  if (emailLimit === "limited" || addressLimit === "limited") {
    return "limited" as const;
  }
  if (emailLimit === "unavailable" || addressLimit === "unavailable") {
    return "unavailable" as const;
  }
  return "allowed" as const;
}

export async function requestAdminSignIn(
  _previousState: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const email = readEmail(formData);

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { message: "Enter a valid email address.", submitted: false };
  }

  if (!isProvisionedOwnerEmail(email)) {
    return {
      message: "If this is the pre-provisioned store owner account, a sign-in email will be sent.",
      submitted: false,
    };
  }

  const limit = await checkRateLimits(email, "request");
  if (limit === "limited") {
    return { message: "Too many sign-in attempts. Please try again later.", submitted: false };
  }
  if (limit === "unavailable") {
    return { message: "Admin sign-in is temporarily unavailable. Please try again later.", submitted: false };
  }

  const supabase = await createServerSupabaseClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!supabase || !siteUrl) {
    return { message: "Admin sign-in is not configured yet. Check the Supabase public environment values.", submitted: false };
  }

  const redirectTo = new URL("/shop/auth/callback?next=%2Fshop%2Fadmin", siteUrl).toString();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
  });

  if (error) {
    return { message: "A sign-in email could not be sent. Check the Supabase Auth email configuration and try again.", submitted: false };
  }

  return {
    message: "A sign-in email has been sent. Enter its one-time code below, or click the sign-in link if your email contains one.",
    submitted: true,
    email,
  };
}

export async function verifyAdminSignIn(
  _previousState: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const email = readEmail(formData);
  const rawToken = formData.get("token");
  const token = typeof rawToken === "string" ? rawToken.trim() : "";

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !isProvisionedOwnerEmail(email)) {
    return { message: "This email is not provisioned for owner administrator access.", submitted: false };
  }

  // The current project sends an eight-digit code. Keep this check server-side;
  // the hidden email and code fields are untrusted client input.
  if (!/^\d{8}$/.test(token)) {
    return {
      message: "Enter the eight-digit code from the latest Kundu Electronics sign-in email.",
      submitted: true,
      email,
    };
  }

  const limit = await checkRateLimits(email, "verify");
  if (limit === "limited") {
    return { message: "Too many code attempts. Request a new sign-in email later.", submitted: true, email };
  }
  if (limit === "unavailable") {
    return { message: "Code verification is temporarily unavailable. Please try again.", submitted: true, email };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { message: "Admin sign-in is temporarily unavailable. Please try again.", submitted: true, email };
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error || !data.user || data.user.email?.trim().toLowerCase() !== email) {
    return {
      message: "That code is invalid, expired, or already used. Request a fresh sign-in email and try again.",
      submitted: true,
      email,
    };
  }

  // A valid Supabase account is not sufficient: the user must still have the
  // owner's administrator profile before the admin console session is accepted.
  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    await supabase.auth.signOut();
    return {
      message: "This account is not provisioned as the store owner administrator.",
      submitted: false,
    };
  }

  redirect("/shop/admin");
}
