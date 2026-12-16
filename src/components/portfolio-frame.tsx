"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader, SiteFooter } from "@/components/portfolio-site-chrome";
import { Fx } from "@/components/fx";
export function PortfolioFrame({children}:{children:ReactNode}) {
 const pathname=usePathname();
 if(pathname==="/shop"||pathname.startsWith("/shop/")) return <>{children}</>;
 return <div className="portfolio-shell"><Fx/><SiteHeader/><main>{children}</main><SiteFooter/></div>;
}
