import { NextResponse, type NextRequest } from "next/server";
import { hashGuestOrderAccessToken, isUuid, parseHmacSecret } from "@/lib/checkout/security";
import { jsonError } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ orderId: string }> };

async function getAccountOwnedOrderSummary(
  orderId: string,
  userId: string,
  admin: NonNullable<ReturnType<typeof createAdminSupabaseClient>>,
) {
  // The service-role client is used only after this exact ownership filter is applied.
  const { data: order, error: orderError } = await admin.from("orders")
    .select("id,order_number,customer_name,delivery_zone_name_snapshot,delivery_city,order_status,stock_status,payment_status,payment_preference,fulfilment_status,subtotal_bdt,delivery_charge_bdt,total_bdt,created_at")
    .eq("id", orderId)
    .eq("customer_user_id", userId)
    .maybeSingle();

  if (orderError || !order) return null;

  const [itemsResult, paymentResult] = await Promise.all([
    admin.from("order_items")
      .select("sku_snapshot,product_name_snapshot,variant_name_snapshot,unit_price_bdt,quantity,line_total_bdt")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true }),
    admin.from("payment_submissions")
      .select("method,status,submitted_at,rejection_reason")
      .eq("order_id", orderId)
      .order("submitted_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (itemsResult.error || paymentResult.error) return null;

  return {
    orderId: order.id,
    orderNumber: order.order_number,
    customerName: order.customer_name,
    deliveryZone: order.delivery_zone_name_snapshot,
    deliveryCity: order.delivery_city,
    orderStatus: order.order_status,
    stockStatus: order.stock_status,
    paymentStatus: order.payment_status,
    paymentPreference: order.payment_preference,
    fulfilmentStatus: order.fulfilment_status,
    subtotalBdt: Number(order.subtotal_bdt),
    deliveryChargeBdt: Number(order.delivery_charge_bdt),
    totalBdt: Number(order.total_bdt),
    createdAt: order.created_at,
    items: (itemsResult.data ?? []).map((item) => ({
      sku: item.sku_snapshot,
      name: item.product_name_snapshot,
      variant: item.variant_name_snapshot,
      unitPriceBdt: Number(item.unit_price_bdt),
      quantity: Number(item.quantity),
      lineTotalBdt: Number(item.line_total_bdt),
    })),
    payment: paymentResult.data ? {
      method: paymentResult.data.method,
      status: paymentResult.data.status,
      submittedAt: paymentResult.data.submitted_at,
      rejectionReason: paymentResult.data.rejection_reason,
    } : null,
  };
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { orderId } = await context.params;
  if (!isUuid(orderId)) return jsonError(404, "Order not found.");

  const admin = createAdminSupabaseClient();
  if (!admin) return jsonError(503, "Order services are temporarily unavailable.");

  // A signed-in customer can open an order from any device. Claim only unlinked
  // guest checkouts that match the authenticated user's confirmed Supabase email.
  const userClient = await createServerSupabaseClient();
  if (userClient) {
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (!userError && user) {
      await userClient.rpc("claim_orders_for_verified_email");
      const accountOrder = await getAccountOwnedOrderSummary(orderId, user.id, admin);
      if (accountOrder) {
        return NextResponse.json({ order: accountOrder }, {
          headers: { "Cache-Control": "no-store, private" },
        });
      }
    }
  }

  // Preserve secure, browser-bound access for genuine guest checkouts.
  const token = request.cookies.get(`ke_order_${orderId}`)?.value;
  const secret = parseHmacSecret(process.env.APP_HMAC_SECRET);
  if (!token || !secret) return jsonError(404, "Order not found.");

  const tokenHash = hashGuestOrderAccessToken(secret, token);
  const { data, error } = await admin.rpc("get_guest_order_summary", {
    p_order_id: orderId,
    p_order_access_token_hash: tokenHash,
  });
  if (error || !data || typeof data !== "object") return jsonError(404, "Order not found.");

  return NextResponse.json({ order: data }, {
    headers: { "Cache-Control": "no-store, private" },
  });
}
