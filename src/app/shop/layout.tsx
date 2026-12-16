import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CartProvider } from "@/components/cart/cart-provider";
import { FacebookReviewInvite } from "@/components/facebook-review-invite";
import { PwaRegister } from "@/components/pwa-register";
export const metadata: Metadata = {
 title: { default: "Kundu Electronics", template: "%s | Kundu Electronics" },
 description: "Affordable components. Practical solutions. Student-focused.",
 manifest: "/manifest.webmanifest",
 appleWebApp: { capable: true, title: "Kundu Electronics", statusBarStyle: "default" }
};
export default function ShopLayout({children}:Readonly<{children:ReactNode}>){return <CartProvider><div className="shop-site"><SiteHeader/><main>{children}</main><SiteFooter/><FacebookReviewInvite/><PwaRegister/></div></CartProvider>}
