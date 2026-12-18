"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AccountIcon, CartIcon, CloseIcon, MenuIcon } from "@/components/icons";
import { SearchBox } from "@/components/search-box";
import { ThemeToggle } from "@/components/theme-toggle";
import { useCart } from "@/components/cart/cart-provider";

const primaryLinks = [
  { href: "https://www.kundu.tech/products", label: "Products" },
  { href: "/shop/projects", label: "Projects" },
  { href: "/shop/gallery", label: "Photo gallery" },
  { href: "/shop/support", label: "Support" },
  { href: "/shop/about", label: "About the Founder" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const { itemCount } = useCart();
  const pathname = usePathname();

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    let mounted = true;
    void supabase.auth.getUser().then(({ data: { user } }) => { if (mounted) setSignedIn(Boolean(user)); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (mounted) setSignedIn(Boolean(session?.user)); });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  return (
    <>
      <div className="announcement-bar"><span className="announcement-dot" /> Electronic components in Khulna <span className="announcement-divider">/</span> Kundu Electronics</div>
      <header className="site-header">
        <div className="header-main container">
          <Link href="/shop" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark"><Image src="/images/brand/logo.png" alt="Kundu Electronics logo" width={52} height={52} priority /></span>
            <span className="brand-copy"><strong>KUNDU</strong><small>ELECTRONICS</small></span>
          </Link>
          <div className="header-search"><SearchBox /></div>
          <div className="header-actions">
            <ThemeToggle />
            <Link href="/shop/account" className="account-link" onClick={() => setMenuOpen(false)} aria-label={signedIn ? "Open your customer account" : "Sign in to your customer account"}><AccountIcon /><span>{signedIn ? "My account" : "Sign in"}</span></Link>
            <Link href="/shop/cart" className="cart-link"><CartIcon /><span>Cart</span><span className="cart-count">{itemCount}</span></Link>
            <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
        <div className={`nav-row ${menuOpen ? "nav-row-open" : ""}`}>
          <nav className="container primary-nav" aria-label="Main navigation">
            {primaryLinks.map((link) => <Link href={link.href} key={link.href} aria-current={link.href.startsWith("http") ? undefined : (pathname === link.href || pathname.startsWith(link.href + "/")) ? "page" : undefined} onClick={() => setMenuOpen(false)}>{link.label}</Link>)}
          </nav>
        </div>
        {menuOpen && <button className="mobile-nav-backdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      </header>
    </>
  );
}
