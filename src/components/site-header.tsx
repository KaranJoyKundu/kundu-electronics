"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AccountIcon, CartIcon, ChevronDownIcon, CloseIcon, HeartIcon, MenuIcon } from "@/components/icons";
import { SearchBox } from "@/components/search-box";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { AnnouncementBar } from "@/components/ui/announcement-bar";
import { OpenStatusBadge } from "@/components/ui/open-status";
import { useLanguage } from "@/components/ui/language-provider";
import { useCart } from "@/components/cart/cart-provider";
import { features } from "@/config/features";
import { productsCategoryHref, SHOP_PRODUCTS_URL } from "@/config/links";
import { useListStore, wishlistStore } from "@/lib/stores/list-store";
import type { DictKey } from "@/lib/i18n/dictionary";

export interface HeaderCategory { slug: string; name: string }

const primaryLinks: Array<{ href: string; key: DictKey; external?: boolean; mega?: boolean }> = [
  { href: SHOP_PRODUCTS_URL, key: "nav.shop", external: true, mega: true },
  { href: "/shop/projects", key: "nav.projects" },
  { href: "/shop/gallery", key: "nav.gallery" },
  { href: "/shop/support", key: "nav.support" },
  { href: "/shop/about", key: "nav.about" },
];

/** Close a floating panel on outside click or Escape. */
function useDismiss(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) { if (ref.current && !ref.current.contains(event.target as Node)) onClose(); }
    function onKey(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open, onClose, ref]);
}

export function SiteHeader({ categories = [] }: { categories?: readonly HeaderCategory[] }) {
  const router = useRouter();
  const { t, num } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [stuck, setStuck] = useState(false);
  const { itemCount } = useCart();
  const wishlist = useListStore(wishlistStore);
  const megaRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const [bump, setBump] = useState(false);
  const previousCount = useRef(itemCount);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    let mounted = true;
    void supabase.auth.getUser().then(({ data: { user } }) => { if (mounted) setSignedIn(Boolean(user)); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (mounted) setSignedIn(Boolean(session?.user)); });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (itemCount > previousCount.current) {
      const start = window.setTimeout(() => setBump(true), 0);
      const end = window.setTimeout(() => setBump(false), 420);
      previousCount.current = itemCount;
      return () => { window.clearTimeout(start); window.clearTimeout(end); };
    }
    previousCount.current = itemCount;
  }, [itemCount]);

  useDismiss(megaOpen, () => setMegaOpen(false), megaRef);
  useDismiss(accountOpen, () => setAccountOpen(false), accountRef);

  async function signOut() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/shop");
    router.refresh();
  }

  const wishlistCount = wishlist.length;

  return (
    <>
      <a className="skip-link" href="#main-content">{t("header.skip")}</a>
      <AnnouncementBar />
      <header className={`site-header ${features.stickyHeader ? "site-header-sticky" : ""} ${stuck ? "is-stuck" : ""}`}>
        <div className="header-main container">
          <Link href="/shop" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark"><Image src="/images/brand/logo.png" alt="Kundu Electronics logo" width={52} height={52} priority /></span>
            <span className="brand-copy"><strong>KUNDU</strong><small>ELECTRONICS</small></span>
          </Link>
          <div className="header-search"><SearchBox /></div>
          <div className="header-actions">
            <LanguageToggle />
            <ThemeToggle />
            <Link href="/shop/wishlist" className="icon-btn header-wishlist" aria-label={`${t("header.wishlist")}${wishlistCount ? ` (${wishlistCount})` : ""}`} title={t("header.wishlist")}>
              <HeartIcon />{wishlistCount > 0 && <span className="icon-badge">{num(wishlistCount)}</span>}
            </Link>
            <div className="account-menu" ref={accountRef}>
              <button type="button" className="icon-btn account-menu-trigger" aria-haspopup="menu" aria-expanded={accountOpen} aria-controls="account-menu-panel"
                aria-label={signedIn ? t("header.account") : t("header.signin")} title={signedIn ? t("header.account") : t("header.signin")} onClick={() => setAccountOpen((value) => !value)}>
                <AccountIcon />{signedIn && <i className="account-dot" aria-hidden="true" />}
              </button>
              {accountOpen && (
                <div id="account-menu-panel" className="account-menu-panel" role="menu">
                  {signedIn ? (
                    <>
                      <Link role="menuitem" href="/shop/account" onClick={() => setAccountOpen(false)}>{t("header.profile")}</Link>
                      <Link role="menuitem" href="/shop/orders" onClick={() => setAccountOpen(false)}>{t("header.orders")}</Link>
                      <Link role="menuitem" href="/shop/wishlist" onClick={() => setAccountOpen(false)}>{t("header.wishlist")}</Link>
                      <Link role="menuitem" href="/shop/support" onClick={() => setAccountOpen(false)}>{t("header.help")}</Link>
                      <button role="menuitem" type="button" onClick={() => { void signOut(); }}>Sign out</button>
                    </>
                  ) : (
                    <>
                      <Link role="menuitem" className="account-menu-primary" href="/shop/account/login?next=%2Fshop%2Faccount" onClick={() => setAccountOpen(false)}>{t("header.signin")}</Link>
                      <Link role="menuitem" href="/shop/orders" onClick={() => setAccountOpen(false)}>{t("header.orders")}</Link>
                      <Link role="menuitem" href="/shop/wishlist" onClick={() => setAccountOpen(false)}>{t("header.wishlist")}</Link>
                      <Link role="menuitem" href="/shop/support" onClick={() => setAccountOpen(false)}>{t("header.help")}</Link>
                    </>
                  )}
                </div>
              )}
            </div>
            {/* Phone layout keeps the original text link. */}
            <Link href="/shop/account" className="account-link" onClick={() => setMenuOpen(false)} aria-label={signedIn ? "Open your customer account" : "Sign in to your customer account"}><AccountIcon /><span>{signedIn ? t("header.account") : t("header.signin")}</span></Link>
            <Link href="/shop/cart" className={`cart-link ${bump ? "is-bumped" : ""}`} aria-label={`${t("header.cart")}, ${itemCount}`}><CartIcon /><span className="cart-link-label">{t("header.cart")}</span><span className="cart-count">{num(itemCount)}</span></Link>
            <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
        <div className={`nav-row ${menuOpen ? "nav-row-open" : ""}`}>
          <div className="container nav-row-inner">
            <nav className="primary-nav" aria-label="Main navigation">
              {primaryLinks.map((link) => link.mega ? (
                <div className="nav-mega" key={link.key} ref={megaRef} onMouseEnter={() => setMegaOpen(true)} onMouseLeave={() => setMegaOpen(false)}>
                  <a href={link.href} onClick={() => setMenuOpen(false)}>{t(link.key)}</a>
                  <button type="button" className="nav-mega-toggle" aria-expanded={megaOpen} aria-controls="mega-menu-panel" aria-label="Show shop categories" onClick={() => setMegaOpen((value) => !value)}><ChevronDownIcon /></button>
                  {megaOpen && (
                    <div id="mega-menu-panel" className="mega-panel">
                      <div className="mega-columns">
                        <div className="mega-col">
                          <span className="mega-heading">Categories</span>
                          {categories.length > 0 ? (
                            <ul>{categories.slice(0, 12).map((category) => <li key={category.slug}><a href={productsCategoryHref(category.slug)} onClick={() => setMegaOpen(false)}>{category.name}</a></li>)}</ul>
                          ) : <p className="mega-empty">Browse the full catalogue to see every category.</p>}
                        </div>
                        <div className="mega-col">
                          <span className="mega-heading">Quick links</span>
                          <ul>
                            <li><a href={SHOP_PRODUCTS_URL} onClick={() => setMegaOpen(false)}>All products</a></li>
                            <li><Link href="/shop/projects" onClick={() => setMegaOpen(false)}>Project kits</Link></li>
                            <li><Link href="/shop/bulk-order" onClick={() => setMegaOpen(false)}>{t("nav.bulk")}</Link></li>
                            <li><Link href="/shop/faq" onClick={() => setMegaOpen(false)}>{t("nav.faq")}</Link></li>
                            <li><Link href="/shop/wishlist" onClick={() => setMegaOpen(false)}>{t("header.wishlist")}</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-feature">
                          <span className="mega-heading">Need help choosing?</span>
                          <p>Send the part number or your project idea and we will help you find the right component.</p>
                          <Link className="button button-primary" href="/shop/support" onClick={() => setMegaOpen(false)}>{t("nav.support")}</Link>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : <Link href={link.href} key={link.key} onClick={() => setMenuOpen(false)}>{t(link.key)}</Link>)}
            </nav>
            <OpenStatusBadge className="nav-status" />
          </div>
        </div>
        {menuOpen && <button className="mobile-nav-backdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      </header>
    </>
  );
}
