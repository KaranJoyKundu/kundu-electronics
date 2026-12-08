import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CartProvider } from "@/components/cart/cart-provider";
import { FacebookReviewInvite } from "@/components/facebook-review-invite";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";
import "./theme-overrides.css";

export const metadata: Metadata = {
  title: {
    default: "Kundu Electronics | Electronics Components in Khulna",
    template: "%s | Kundu Electronics",
  },
  description: "Explore electronics components and tools from Kundu Electronics in Khulna, Bangladesh.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  icons: { icon: "/images/brand/logo.png", apple: "/images/brand/logo.png" },\n  manifest: "/manifest.webmanifest",\n  appleWebApp: { capable: true, title: "Kundu Electronics", statusBarStyle: "default" },
};

const themeInitialization = `(function(){try{var saved=localStorage.getItem("kundu-theme");var theme=(saved==="dark"||saved==="light")?saved:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;}catch(_){document.documentElement.dataset.theme="light";}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en-BD" data-scroll-behavior="smooth">
      <body>
        <CartProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
          <FacebookReviewInvite />
          <PwaRegister />
        </CartProvider>
      </body>
    </html>
  );
}
