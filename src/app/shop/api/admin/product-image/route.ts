import { NextRequest } from "next/server";
import { jsonError } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getStorePrincipal } from "@/lib/supabase/authz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Stream private product-image bytes through this app; never expose a signed Storage URL to the browser. */
export async function GET(request: NextRequest) {
  const principal = await getStorePrincipal();
  if (!principal) return jsonError(404, "Image was not found.");

  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpe?g|png|webp|avif)$/i.test(path)) {
    return jsonError(400, "Image path is invalid.");
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return jsonError(503, "Image storage is unavailable.");
  const { data, error } = await admin.storage.from("product-images").createSignedUrl(path, 60);
  if (error || !data?.signedUrl) return jsonError(404, "Image was not found.");

  const upstream = await fetch(data.signedUrl, { cache: "no-store" });
  if (!upstream.ok) return jsonError(404, "Image was not found.");
  const contentType = upstream.headers.get("content-type")?.split(";")[0]?.toLowerCase() ?? "";
  if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)) return jsonError(415, "Image format is not supported.");

  return new Response(await upstream.arrayBuffer(), {
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=60",
    },
  });
}
