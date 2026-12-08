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
      <section className="footer-contact-band" aria-label="Pickup, payment and contact information">
        <div className="footer-service-strip">
          <div className="container footer-service-grid">
            <div><strong>Pickup</strong><span>Pocket Gate, KUET, Khulna</span></div>
            <div><strong>Opening hours</strong><span>{business.contact.openingHours}</span></div>
            <div><strong>Payment</strong><span>{paymentLabel}</span></div>
            <div><strong>Delivery</strong><span>Khulna-area delivery options shown at checkout</span></div>
            <div><strong>At delivery</strong><span>Check your order before accepting it</span></div>
          </div>
        </div>
        <div className="container footer-contact-cta">
          <div className="footer-contact-copy">
            <h2>Looking for a part?</h2>
            <p>Send us the part number, a photo or your project details. We will help you find the right component and check availability.</p>
          </div>
          <div className="footer-contact-actions">
            <a className="button button-dark" href={business.contact.whatsappUrl} target="_blank" rel="noreferrer">WhatsApp us <span aria-hidden="true">→</span></a>
            <Link className="text-link" href="/contact">Contact details <span aria-hidden="true">→</span></Link>
          </div>
          <div className="footer-contact-meta">
            <a href={`tel:${business.contact.publicPhone}`}>{business.contact.publicPhoneDisplay}</a>
            <span>{business.contact.publicAddress}</span>
            <a href={`mailto:${business.contact.publicEmail}`}>{business.contact.publicEmail}</a>
          </div>
        </div>
      </section>
      <footer className="site-footer">
        <div className="container footer-main">
          <div className="footer-brand-column">
            <Link href="/" className="footer-brand"><Image src="/images/brand/logo.png" alt="Kundu Electronics logo" width={76} height={76} /><span>KUNDU<br />ELECTRONICS</span></Link>
            <p>Electronic components, project kits and technical support for students and hobbyists in Khulna.</p>
            <span className="footer-location">{business.locationLabel}</span>
          </div>
          <div className="footer-links-column"><h2>Explore</h2><Link href="/shop">Shop all</Link><Link href="/cart">Shopping cart</Link><Link href="/account">My profile</Link><Link href="/projects">Projects</Link><Link href="/about">About the Founder</Link></div>
          <div className="footer-links-column"><h2>Help</h2><Link href="/support">Support</Link><Link href="/contact">Contact</Link><Link href="/shipping-returns">Shipping & returns</Link><Link href="/feedback">Share feedback</Link><Link href="/reviews">Customer reviews</Link><Link href="/privacy">Privacy</Link></div>
          <div className="footer-contact-column"><h2>Get in touch</h2><a href={`tel:${business.contact.publicPhone}`}>{business.contact.publicPhoneDisplay}</a><a href={`mailto:${business.contact.publicEmail}`}>{business.contact.publicEmail}</a><a href={business.contact.facebookUrl} target="_blank" rel="noreferrer">Facebook</a><p>{business.contact.publicAddress}</p><p>Opening hours: {business.contact.openingHours}</p><p>Payment methods: {paymentLabel}.</p></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} Kundu Electronics</span><span>Prices and stock are updated regularly and may change without notice.</span></div>
      </footer>
    </>
  );
}
