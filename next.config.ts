import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const projectRoot = dirname(fileURLToPath(import.meta.url));
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
const supabaseSocketOrigin = supabaseOrigin.replace(/^https:/, "wss:");
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  ("connect-src 'self' " + supabaseOrigin + " " + supabaseSocketOrigin).trim(),
  "frame-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "9mb" },
    // Next 16.4.x's CLI checker can load incompatible stale .next/dev route
    // validators during production builds. Its TypeScript API checker filters
    // the development type directory; the standalone typecheck uses a dedicated
    // tsconfig that excludes it explicitly.
    useTypeScriptCli: false,
  },
  async redirects() {\n    return [\n      { source: "/products/common-cathod-7-segment-display-p131", destination: "/products/common-cathode-7-segment-display-p131", permanent: true },\n      { source: "/products/7809-p117", destination: "/products/7809-voltage-regulator-ic-p117", permanent: true },\n      { source: "/products/10f-electrolytic-capacitor-p104", destination: "/products/10uf-electrolytic-capacitor-p104", permanent: true },\n      { source: "/products/10-f-25v-electrolytic-capacitor-p108", destination: "/products/10uf-25v-electrolytic-capacitor-p108", permanent: true },\n    ];\n  },\n  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ],
    }];
  },
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
