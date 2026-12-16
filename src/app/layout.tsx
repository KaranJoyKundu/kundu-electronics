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
    default: "Kundu.tech — Engineering, built in public",
    template: "%s — Kundu.tech",
  },
  description: "Engineering projects, experiments, robotics, electronics and practical technology by Karan Joy Kundu.",
  metadataBase: new URL("https://kundu.tech"),
  icons: { icon: "/images/brand/logo.png", apple: "/images/brand/logo.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Kundu Electronics", statusBarStyle: "default" },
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
