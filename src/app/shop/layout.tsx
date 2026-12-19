import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../shop-upgrade.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CartProvider } from "@/components/cart/cart-provider";
import { FacebookReviewInvite } from "@/components/facebook-review-invite";
import { PwaRegister } from "@/components/pwa-register";
import { LanguageProvider } from "@/components/ui/language-provider";
import { ToastProvider } from "@/components/ui/toast";
import { QuickViewProvider } from "@/components/shop/quick-view";
import { CompareBar } from "@/components/shop/compare-bar";
import { BackToTop } from "@/components/ui/back-to-top";
import { ContactDock } from "@/components/ui/contact-dock";
import { MobileBottomNav } from "@/components/shop/mobile-bottom-nav";
import { JsonLd } from "@/components/ui/json-ld";
import { business } from "@/config/business";
import { features } from "@/config/features";
import { SITE_ORIGIN } from "@/config/links";
import { getStorefrontCategories } from "@/data/storefront";

const description = "Affordable components. Practical solutions. Student-focused.";

export const metadata: Metadata = {
  title: { default: "Kundu Electronics", template: "%s | Kundu Electronics" },
  description,
  manifest: "/manifest.webmanifest",
  applicationName: "Kundu Electronics",
  keywords: ["electronics components Khulna", "Arduino Bangladesh", "ESP32 Bangladesh", "KUET electronics shop", "Kundu Electronics"],
  appleWebApp: { capable: true, title: "Kundu Electronics", statusBarStyle: "black-translucent" },
  openGraph: {
    type: "website", siteName: "Kundu Electronics", locale: "en_BD", url: `${SITE_ORIGIN}/shop`,
    title: "Kundu Electronics: electronic components in Khulna", description,
    images: [{ url: "/images/brand/logo.png", width: 288, height: 288, alt: "Kundu Electronics logo" }],
  },
  twitter: { card: "summary", title: "Kundu Electronics", description, images: ["/images/brand/logo.png"] },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fbfaf7" }, { media: "(prefers-color-scheme: dark)", color: "#191817" }],
};

const localBusiness = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: business.name,
  alternateName: business.alternativeTradingName,
  description: business.tagline,
  url: `${SITE_ORIGIN}/shop`,
  image: `${SITE_ORIGIN}/images/brand/logo.png`,
  logo: `${SITE_ORIGIN}/images/brand/logo.png`,
  telephone: business.contact.publicPhone,
  email: business.contact.publicEmail,
  currenciesAccepted: business.currency.code,
  address: { "@type": "PostalAddress", streetAddress: "Pocket Gate, KUET, Fulbarigate", addressLocality: "Khulna", postalCode: "9202", addressCountry: "BD" },
  openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" }],
  sameAs: [business.contact.facebookUrl],
};

export default async function ShopLayout({ children }: Readonly<{ children: ReactNode }>) {
  const categories = (await getStorefrontCategories().catch(() => [])).filter((category) => !category.parentSlug).map((category) => ({ slug: category.slug, name: category.name }));
  return (
    <LanguageProvider>
      <ToastProvider>
        <CartProvider>
          <QuickViewProvider>
            <div className="shop-site">
              <SiteHeader categories={categories} />
              <main id="main-content" tabIndex={-1}>{children}</main>
              <SiteFooter />
              <CompareBar />
              <FacebookReviewInvite />
              <PwaRegister />
              <BackToTop />
              {features.contactDock && <ContactDock />}
              {features.mobileBottomNav && <MobileBottomNav />}
              <JsonLd data={localBusiness} />
            </div>
          </QuickViewProvider>
        </CartProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}
