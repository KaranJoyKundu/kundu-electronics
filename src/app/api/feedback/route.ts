import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { consumeRequestRateLimit, isAllowedMutationOrigin, jsonError, readJsonBody } from "@/lib/security/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = new Set(["website", "products", "orders", "delivery", "other"]);

function boundedString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : null;
}

export async function POST(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return jsonError(403, "Request origin is not allowed.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return jsonError(415, "Expected a JSON request.");
  }

  const limited = await consumeRequestRateLimit(request, "customer-feedback", 3600, 4);
  if (limited === "limited") return jsonError(429, "Too many feedback submissions. Please try again later.");
  if (limited === "unavailable") return jsonError(503, "Feedback is temporarily unavailable. Please try again later.");

  const payload = await readJsonBody(request, 12_000);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return jsonError(400, "Check the feedback form and try again.");
  }

  const body = payload as Record<string, unknown>;
  // Quietly accept but ignore bot submissions caught by the hidden honeypot.
  if (typeof body.companyWebsite === "string" && body.companyWebsite.trim()) {
    return NextResponse.json({ message: "Thank you. Your feedback has been received." }, { status: 201 });
  }

  const displayName = boundedString(body.displayName ?? "", 120);
  const enteredEmail = boundedString(body.email ?? "", 254);
  const category = boundedString(body.category, 20);
  const orderNumber = boundedString(body.orderNumber ?? "", 48);
  const message = boundedString(body.message, 3000);

  if (displayName === null || enteredEmail === null || orderNumber === null || !category || !categories.has(category)
    || !message || message.length < 12
    || (enteredEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enteredEmail))) {
    return jsonError(400, "Check the required fields. Feedback must be at least 12 characters.");
  }

  const userClient = await createServerSupabaseClient();
  let customerUserId: string | null = null;
  let email = enteredEmail || null;
  if (userClient) {
    const { data: { user } } = await userClient.auth.getUser();
    if (user) {
      customerUserId = user.id;
      email = user.email ?? email;
    }
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return jsonError(503, "Feedback is temporarily unavailable. Please try again later.");

  const { error } = await admin.from("customer_feedback").insert({
    customer_user_id: customerUserId,
    display_name: displayName || null,
    email,
    category,
    order_number: orderNumber || null,
    message,
    status: "new",
  });

  if (error) {
    console.error("Customer feedback could not be stored.");
    return jsonError(503, "Your feedback could not be saved right now. Please try again.");
  }

  return NextResponse.json({
    message: "Thank you , your feedback has been sent to the Kundu Electronics team.",
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
