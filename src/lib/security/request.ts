import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { hmacSha256Hex, parseHmacSecret } from "@/lib/checkout/security";

export async function readJsonBody(request: NextRequest, maxBytes = 16_384): Promise<unknown | null> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) return null;
  if (!request.body) return null;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }

  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return null;
  }
}

export function isAllowedMutationOrigin(request: NextRequest): boolean {
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin) return false;

  try {
    const incomingUrl = new URL(requestOrigin);
    const incomingOrigin = incomingUrl.origin;

    // Accept strict same-origin mutations on the host that served the page.
    // This covers canonical, deployment, and domain aliases without allowing
    // cross-origin requests. In production, require HTTPS.
    if (
      incomingOrigin === request.nextUrl.origin
      && (process.env.NODE_ENV !== "production" || incomingUrl.protocol === "https:")
    ) return true;

    if (configuredOrigin && incomingOrigin === new URL(configuredOrigin).origin) return true;

    // Vercel's immutable deployment URL is a legitimate same-deployment origin,
    // including for deployments explicitly targeted to Production. VERCEL_URL is
    // supplied by the trusted Vercel runtime and contains only the deployment host.
    const vercelDeploymentHost = process.env.VERCEL_URL;
    if (
      vercelDeploymentHost
      && incomingUrl.protocol === "https:"
      && incomingUrl.hostname === vercelDeploymentHost.toLowerCase()
      && incomingUrl.hostname.endsWith(".vercel.app")
    ) return true;

    // Vercel Preview deployments are also served from their immutable deployment
    // URL and branch aliases. NEXT_PUBLIC_SITE_URL intentionally remains the
    // production canonical URL, so requiring it here rejects legitimate Preview
    // checkout/admin POSTs with "Request origin is not allowed".
    if (process.env.VERCEL_ENV === "preview") {
      const deploymentOrigin = request.nextUrl.origin;
      const incomingUrl = new URL(incomingOrigin);
      const deploymentUrl = new URL(deploymentOrigin);
      const productionHostname = configuredOrigin ? new URL(configuredOrigin).hostname : null;

      return incomingOrigin === deploymentOrigin
        && incomingUrl.protocol === "https:"
        && incomingUrl.hostname.endsWith(".vercel.app")
        && incomingUrl.hostname !== productionHostname
        && deploymentUrl.hostname === incomingUrl.hostname;
    }

    return false;
  } catch {
    return false;
  }
}

export function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Avatar uploads are rate-limited by the authenticated account, not by proxy IP.
 * The database function derives auth.uid() itself, so callers cannot choose another
 * user's bucket or submit arbitrary rate-limit identifiers. This avoids depending
 * on the privileged service-role key just to consume the rate limit.
 */
export async function consumeCustomerAvatarRateLimit(
  windowSeconds: number,
  maxRequests: number,
): Promise<"allowed" | "limited" | "unavailable"> {
  const client = await createServerSupabaseClient();
  if (!client) return "unavailable";

  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) return "unavailable";

  const { data, error } = await client.rpc("consume_customer_avatar_rate_limit", {
    p_window_seconds: windowSeconds,
    p_max_requests: maxRequests,
  });
  if (error || typeof data !== "boolean") return "unavailable";
  return data ? "allowed" : "limited";
}

/** Rate limiting fails closed if the DB or HMAC secret is unavailable. */
export async function consumeIdentifierRateLimit(
  scope: string,
  identifier: string,
  windowSeconds: number,
  maxRequests: number,
): Promise<"allowed" | "limited" | "unavailable"> {
  const client = createAdminSupabaseClient();
  const secret = parseHmacSecret(process.env.APP_HMAC_SECRET);
  if (!client || !secret || !identifier || identifier.length > 254) return "unavailable";

  const identifierHash = hmacSha256Hex(secret, `rate-limit:v1:${scope}:${identifier}`);
  const { data, error } = await client.rpc("consume_rate_limit", {
    p_scope: scope,
    p_identifier_hash: identifierHash,
    p_window_seconds: windowSeconds,
    p_max_requests: maxRequests,
  });
  if (error || typeof data !== "boolean") return "unavailable";
  return data ? "allowed" : "limited";
}

/** Uses only the reverse-proxy-provided x-real-ip header in production. */
export async function consumeRequestRateLimit(
  request: NextRequest,
  scope: string,
  windowSeconds: number,
  maxRequests: number,
): Promise<"allowed" | "limited" | "unavailable"> {
  // Vercel supplies x-real-ip on most requests. Some proxy paths expose only
  // x-forwarded-for; use its final hop (the address appended by the trusted edge),
  // not the first client-controlled value. Never accept an arbitrary forwarded
  // string or an unbounded identifier as the rate-limit key.
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  const forwardedLastHop = forwarded?.split(",").map((part) => part.trim()).filter(Boolean).at(-1);
  const candidate = realIp || forwardedLastHop || (process.env.NODE_ENV === "development" ? "local-development" : null);
  const trustedAddress = candidate && candidate.length <= 64
    && /^[0-9a-fA-F:.]+$/.test(candidate)
    ? candidate.toLowerCase()
    : null;
  if (!trustedAddress) return "unavailable";
  return consumeIdentifierRateLimit(scope, trustedAddress, windowSeconds, maxRequests);
}
