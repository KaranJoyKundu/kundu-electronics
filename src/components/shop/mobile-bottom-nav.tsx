"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartIcon, GridIcon, HeartIcon, HomeIcon, AccountIcon } from "@/components/icons";
import { useCart } from "@/components/cart/cart-provider";
import { useLanguage } from "@/components/ui/language-provider";
import { SHOP_PRODUCTS_URL } from "@/config/links";

/** Opt-in phone bottom navigation (features.mobileBottomNav). Hidden on desktop by CSS. */
export function MobileBottomNav() {
  const { t, num } = useLanguage();
  const { itemCount } = useCart();
  const pathname = usePathname();
  const item = (active: boolean) => `bottom-nav-item ${active ? "is-active" : ""}`;
  return (
    <nav className="bottom-nav" aria-label="Quick navigation">
      <Link href="/shop" className={item(pathname === "/shop")}><HomeIcon /><span>Home</span></Link>
      <a href={SHOP_PRODUCTS_URL} className={item(false)}><GridIcon /><span>{t("nav.shop")}</span></a>
      <Link href="/shop/wishlist" className={item(pathname === "/shop/wishlist")}><HeartIcon /><span>{t("header.wishlist")}</span></Link>
      <Link href="/shop/cart" className={item(pathname === "/shop/cart")}><CartIcon />{itemCount > 0 && <b className="bottom-nav-badge">{num(itemCount)}</b>}<span>{t("header.cart")}</span></Link>
      <Link href="/shop/account" className={item(pathname.startsWith("/shop/account"))}><AccountIcon /><span>{t("header.signin")}</span></Link>
    </nav>
  );
}
