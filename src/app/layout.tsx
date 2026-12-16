import type { Metadata } from "next";
import { PortfolioFrame } from "@/components/portfolio-frame";
import "./globals.css";
import "./theme-overrides.css";
import "./portfolio.css";
import "./portfolio-redesign.css";
export const metadata: Metadata = {
 metadataBase: new URL("https://kundu.tech"),
 title: { default: "Kundu.tech — Engineering, built in public", template: "%s — Kundu.tech" },
 description: "A home for engineering projects, experiments, practical technology and the work behind them.",
 openGraph: { title: "Kundu.tech — Engineering, built in public", description: "Projects, experiments and practical engineering.", url: "https://kundu.tech", siteName: "Kundu.tech", type: "website" }
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body><PortfolioFrame>{children}</PortfolioFrame></body></html>}
