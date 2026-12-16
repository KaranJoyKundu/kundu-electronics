import type { MetadataRoute } from "next";
const siteUrl = "https://kundu.tech";
export default function robots(): MetadataRoute.Robots {
 return {
  rules: {
   userAgent: "*",
   allow: ["/", "/projects", "/about", "/contact", "/lab", "/achievements", "/blog", "/shop", "/shop/catalogue", "/shop/products/", "/shop/projects", "/shop/about", "/shop/contact", "/shop/gallery", "/shop/reviews", "/shop/support", "/shop/shipping-returns", "/shop/privacy", "/shop/terms"],
   disallow: ["/api/", "/auth/", "/shop/api/", "/shop/auth/", "/shop/admin/", "/shop/account/", "/shop/cart", "/shop/checkout", "/shop/orders/"]
  },
  sitemap: `${siteUrl}/sitemap.xml`,
  host: siteUrl
 };
}
