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
  "img-src 'self' data: blob: https://karanjoykundu.github.io",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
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
  async redirects() {
    return [
      { source: "/projects/:slug+", destination: "/shop/projects/:slug+", permanent: true },
      { source: "/products/:path*", destination: "/shop/products/:path*", permanent: true },
      { source: "/cart", destination: "/shop/cart", permanent: true },
      { source: "/account", destination: "/shop/account", permanent: true },
      { source: "/account/:path*", destination: "/shop/account/:path*", permanent: true },
      { source: "/orders/:path*", destination: "/shop/orders/:path*", permanent: true },
      { source: "/admin/:path*", destination: "/shop/admin/:path*", permanent: true },
      { source: "/gallery", destination: "/shop/gallery", permanent: true },
      { source: "/feedback", destination: "/shop/feedback", permanent: true },
      { source: "/reviews", destination: "/shop/reviews", permanent: true },
      { source: "/support", destination: "/shop/support", permanent: true },
      { source: "/privacy", destination: "/shop/privacy", permanent: true },
      { source: "/terms", destination: "/shop/terms", permanent: true },
      { source: "/shipping-returns", destination: "/shop/shipping-returns", permanent: true },
      { source: "/products/common-cathod-7-segment-display-p131", destination: "/products/common-cathode-7-segment-display-p131", permanent: true },
      { source: "/products/7809-p117", destination: "/products/7809-voltage-regulator-ic-p117", permanent: true },
      { source: "/products/10f-electrolytic-capacitor-p104", destination: "/products/10uf-electrolytic-capacitor-p104", permanent: true },
      { source: "/products/10-f-25v-electrolytic-capacitor-p108", destination: "/products/10uf-25v-electrolytic-capacitor-p108", permanent: true },
    ];
  },
  async headers() {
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
