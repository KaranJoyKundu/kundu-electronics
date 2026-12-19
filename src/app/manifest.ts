import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kundu Electronics",
    short_name: "Kundu Electronics",
    description: "Electronics components, project kits and technical support in Khulna, Bangladesh.",
    start_url: "/shop",
    scope: "/",
    display: "standalone",
    background_color: "#191817",
    theme_color: "#191817",
    icons: [
      { src: "/images/brand/logo.png", sizes: "288x288", type: "image/png", purpose: "any" }
    ],
    shortcuts: [
      { name: "Shop all", short_name: "Shop", url: "/shop/products" },
      { name: "Cart", url: "/shop/cart" },
      { name: "Wishlist", url: "/shop/wishlist" },
      { name: "Bulk order inquiry", url: "/shop/bulk-order" }
    ],
    categories: ["shopping", "education", "technology"],
    lang: "en-BD"
  };
}
