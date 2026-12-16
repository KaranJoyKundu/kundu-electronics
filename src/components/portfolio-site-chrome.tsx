"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/projects", label: "Projects" },
  { href: "/lab", label: "Lab" },
  { href: "/achievements", label: "Achievements" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Journal" }
];

const socials = [
  { label: "GitHub", href: "https://github.com/KaranJoyKundu" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/karan-joy-kundu-b460513b3/" },
  { label: "Facebook", href: "https://facebook.com/karan.kundu-0206" },
  { label: "Kundu Electronics", href: "https://www.facebook.com/KunduElectronicsBD" }
];

export function SiteHeader() {
  const pathname = usePathname();
  return <header className="site-header"><div className="nav-shell">
    <Link href="/" className="wordmark" aria-label="Kundu.tech home"><span className="wordmark-mark">K</span><span>kundu<span className="wordmark-dot">.</span>tech</span></Link>
    <nav className="desktop-nav" aria-label="Main navigation">{links.map(item => <Link key={item.href} href={item.href} className={pathname === item.href ? "nav-link active" : "nav-link"}>{item.label}</Link>)}</nav>
    <Link href="/contact" className="nav-contact">Let's talk <span>↗</span></Link>
  </div></header>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-top">
      <div><Link href="/" className="footer-brand">kundu<span>.</span>tech</Link><p>Electronics, software and ideas<br />made tangible through engineering.</p></div>
      <div className="footer-links"><Link href="/projects">Projects</Link><Link href="/lab">Lab notes</Link><Link href="/achievements">Achievements</Link><Link href="/shop">Kundu Electronics</Link><Link href="/contact">Contact</Link></div>
      <div className="footer-social-list">{socials.map(s => <a key={s.label} className="footer-social" href={s.href} target="_blank" rel="noreferrer">{s.label} ↗</a>)}<a className="footer-social" href="mailto:kjkundu2006@gmail.com">Email ↗</a></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} Kundu.tech</span><span>Designed around real work, not noise.</span><a href="mailto:kjkundu2006@gmail.com">kjkundu2006@gmail.com</a></div>
  </footer>;
}
