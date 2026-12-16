import type { Metadata } from "next";
import Link from "next/link";
import { AdminLoginForm } from "@/app/shop/admin/login/admin-login-form";

export const metadata: Metadata = { title: "Admin sign in" };

export default function AdminLoginPage() {
  return (
    <section className="container simple-page admin-auth-page">
      <span className="section-kicker">STORE ADMINISTRATION</span>
      <h1>Admin sign in</h1>
      <p className="simple-lead">Owner-only access. Staff and public sign-in are disabled.</p>
      <div className="notice-panel">
        <strong>Store owner account only</strong>
        <p>Only the owner&apos;s pre-provisioned administrator account can sign in. Enter the one-time code from your email, or use the sign-in link if your email includes one. Staff accounts and public registration cannot access this area.</p>
        <AdminLoginForm />
      </div>
      <p><Link href="/shop">Return to the storefront</Link></p>
    </section>
  );
}
