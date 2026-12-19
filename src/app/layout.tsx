import type { Metadata } from "next";
import { PortfolioFrame } from "@/components/portfolio-frame";
import "./globals.css";
import "./theme-overrides.css";
import "./portfolio.css";
import "./portfolio-redesign.css";
import { SITE_ORIGIN } from "@/config/links";

/* Runs before first paint on /shop pages: dark by default, remembers an explicit light choice, restores language. */
const themeInit = `(function(){try{var p=location.pathname;if(p!=="/shop"&&p.indexOf("/shop/")!==0)return;var d=document.documentElement,t=null,l=null;try{t=localStorage.getItem("kundu-theme");l=localStorage.getItem("kundu-lang")}catch(e){}if(t!=="light"&&t!=="dark")t="dark";d.dataset.theme=t;d.style.colorScheme=t;if(l==="bn")d.lang="bn"}catch(e){document.documentElement.dataset.theme="dark"}})();`;
export const metadata: Metadata = {
 metadataBase: new URL(SITE_ORIGIN),
 title: { default: "Kundu.tech — Engineering, built in public", template: "%s — Kundu.tech" },
 description: "A home for engineering projects, experiments, practical technology and the work behind them.",
 openGraph: { title: "Kundu.tech — Engineering, built in public", description: "Projects, experiments and practical engineering.", url: "https://kundu.tech", siteName: "Kundu.tech", type: "website" }
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeInit}}/></head><body><PortfolioFrame>{children}</PortfolioFrame></body></html>}
