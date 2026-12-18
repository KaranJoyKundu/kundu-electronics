import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CartProvider } from "@/components/cart/cart-provider";
import { FacebookReviewInvite } from "@/components/facebook-review-invite";
import { PwaRegister } from "@/components/pwa-register";
import { BackToTop } from "@/components/back-to-top";
import { CartToast } from "@/components/cart/cart-toast";
import { SearchShortcut } from "@/components/search-shortcut";
import "./shop-polish.css";

export const metadata: Metadata = {
  title: { default: "Kundu Electronics", template: "%s | Kundu Electronics" },
  description: "Affordable components. Practical solutions. Student-focused.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Kundu Electronics", statusBarStyle: "default" },
};

export default function ShopLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <CartProvider>
      <div className="shop-site">
        <a className="skip-link" href="#shop-main">Skip to content</a>
        <SiteHeader />
        <main id="shop-main" tabIndex={-1}>{children}</main>
        <SiteFooter />
        <FacebookReviewInvite />
        <PwaRegister />
        <BackToTop />
        <CartToast />
        <SearchShortcut />
      </div>
    </CartProvider>
  );
}
