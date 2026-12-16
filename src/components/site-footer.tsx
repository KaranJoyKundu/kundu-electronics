import Link from "next/link";
import Image from "next/image";
import { business } from "@/config/business";
import { getPublicCheckoutConfig } from "@/data/storefront";

export async function SiteFooter() {
  const checkout = await getPublicCheckoutConfig();
  const paymentNames = checkout.paymentMethods.map((method) => method.method === "bkash" ? "bKash" : "Nagad");
  const paymentLabel = ["Cash on delivery", ...paymentNames].join(", ");
  return (
    <>
      <footer className="site-footer">
        <div className="container footer-main">
          <div className="footer-brand-column">
            <Link href="/shop" className="footer-brand"><Image src="/images/brand/logo.png" alt="Kundu Electronics logo" width={76} height={76} /><span>KUNDU<br />ELECTRONICS</span></Link>
            <p>Electronic components, project kits and technical support for students and hobbyists in Khulna.</p>
            <span className="footer-location">{business.locationLabel}</span>
          </div>
          <div className="footer-links-column"><h2>Explore</h2><Link href="/">Portfolio home</Link><Link href="/projects">Personal projects</Link><Link href="/lab">Lab notes</Link><Link href="/achievements">Achievements</Link><Link href="/blog">Journal</Link><Link href="/shop">Shop all</Link><Link href="/shop/cart">Shopping cart</Link><Link href="/shop/account">My profile</Link><Link href="/shop/projects">Projects</Link><Link href="/shop/about">About the Founder</Link></div>
          <div className="footer-links-column"><h2>Help</h2><Link href="/shop/support">Support</Link><Link href="/shop/contact">Contact</Link><Link href="/shop/shipping-returns">Shipping & returns</Link><Link href="/shop/feedback">Share feedback</Link><Link href="/shop/reviews">Customer reviews</Link><Link href="/shop/privacy">Privacy</Link><Link href="/shop/terms">Terms & conditions</Link></div>
          <div className="footer-contact-column"><h2>Get in touch</h2><a href={`tel:${business.contact.publicPhone}`}>{business.contact.publicPhoneDisplay}</a><a href={`mailto:${business.contact.publicEmail}`}>{business.contact.publicEmail}</a><a href={business.contact.facebookUrl} target="_blank" rel="noreferrer">Facebook</a><p>{business.contact.publicAddress}</p><p>Opening hours: {business.contact.openingHours}</p><p>Payment methods: {paymentLabel}.</p></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} Kundu Electronics</span><span>Prices and stock are updated regularly and may change without notice.</span></div>
      </footer>
    </>
  );
}
