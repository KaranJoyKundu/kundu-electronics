import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { signOutAdmin } from "./actions";

export default async function ProtectedAdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const principal = await getStorePrincipal();
  if (!principal) redirect("/shop/admin/login");
  return <div className="admin-shell">
    <header className="admin-shell-header">
      <div className="container admin-shell-topbar">
        <Link href="/shop/admin" className="admin-shell-brand"><span className="admin-brand-mark">K</span><span>Kundu Electronics <small>OWNER CONSOLE</small></span></Link>
        <div className="admin-shell-account">
          <span className="admin-account-identity">{principal.email ?? "Signed-in administrator"} <b>{principal.role}</b></span>
          <form action={signOutAdmin}><button type="submit" className="admin-signout-button">Sign out</button></form>
        </div>
      </div>
      <nav className="container admin-nav" aria-label="Administration">
        <Link href="/shop/admin">Overview</Link>
        <Link href="/shop/admin/products">Products</Link>
        <Link href="/shop/admin/categories">Categories</Link>
        <Link href="/shop/admin/inventory">Inventory</Link>
        <Link href="/shop/admin/orders">Orders</Link>
        <Link href="/shop/admin/reviews">Reviews</Link>
        {principal.role === "admin" ? <><Link href="/shop/admin/payments">Payments</Link><Link href="/shop/admin/feedback">Feedback inbox</Link><Link href="/shop/admin/settings">Settings</Link></> : null}
      </nav>
    </header>
    <main className="container admin-shell-main">{children}</main>
  </div>;
}
