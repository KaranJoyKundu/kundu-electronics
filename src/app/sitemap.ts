import type { MetadataRoute } from "next";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { SITE_ORIGIN } from "@/config/links";
const siteUrl=SITE_ORIGIN;
const staticPaths=["","/projects","/about","/lab","/achievements","/blog","/contact","/shop","/shop/faq","/shop/bulk-order","/shop/about","/shop/contact","/shop/projects", "/shop/projects/bee-biped", "/shop/projects/line-follower", "/shop/projects/soccer-bot", "/shop/projects/rc-speed-battle", "/shop/projects/drone","/shop/gallery","/shop/reviews","/shop/feedback","/shop/support","/shop/privacy","/shop/terms","/shop/shipping-returns"] as const;
export const revalidate=3600;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const fixed:MetadataRoute.Sitemap=staticPaths.map(path=>({url:`${siteUrl}${path}`,changeFrequency:path===""?"daily":"weekly",priority:path===""?1:path==="/shop"?0.9:0.6}));
 const supabase=createPublicSupabaseClient();if(!supabase)return fixed;
 const {data,error}=await supabase.from("catalog_products").select("slug,published_at").order("slug").limit(1000);if(error||!data)return fixed;
 const products:MetadataRoute.Sitemap=data.map(p=>({url:`${siteUrl}/shop/products/${p.slug}`,lastModified:p.published_at?new Date(p.published_at):undefined,changeFrequency:"weekly",priority:0.7}));
 return [...fixed,...products];
}
