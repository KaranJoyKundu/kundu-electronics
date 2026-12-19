import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/shop/breadcrumbs";
import { WishlistGrid } from "@/components/shop/recently-viewed";

export const metadata: Metadata = { title: "Your wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <section className="container simple-page">
      <Breadcrumbs items={[{ label: "Home", href: "/shop" }, { label: "Wishlist" }]} />
      <span className="section-kicker">SAVED FOR LATER</span>
      <h1>Your wishlist</h1>
      <p className="simple-lead">Products you saved on this device. Prices and stock are checked again when you order.</p>
      <WishlistGrid />
    </section>
  );
}
