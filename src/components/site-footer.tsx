import Link from "next/link";
import Image from "next/image";
import { business } from "@/config/business";
import { SHOP_PRODUCTS_URL } from "@/config/links";
import { getPublicCheckoutConfig } from "@/data/storefront";
import { PaymentIcons } from "@/components/ui/payment-icons";
import { CopyButton } from "@/components/ui/copy-button";
import { OpenStatusBadge } from "@/components/ui/open-status";
import { T } from "@/components/ui/language-provider";
import { mapsDirectionsUrl } from "@/components/shop/location-card";

export async function SiteFooter() {
  const checkout = await getPublicCheckoutConfig();
  const methods = checkout.paymentMethods.map((method) => method.method === "bkash" ? "bkash" as const : "nagad" as const);
  const alertsMessage = encodeURIComponent("Hello Kundu Electronics, please add me to your offer and restock alerts.");
  return (
    <>
      <footer className="site-footer">
        <div className="container footer-trust" aria-label="Why shop with us">
          <span><i aria-hidden="true">✓</i> <T k="trust.pickup" /></span>
          <span><i aria-hidden="true">✓</i> <T k="trust.pricing" /></span>
          <span><i aria-hidden="true">✓</i> <T k="trust.stock" /></span>
          <span><i aria-hidden="true">✓</i> <T k="trust.support" /></span>
        </div>
        <div className="container footer-main">
          <div className="footer-brand-column">
            <Link href="/shop" className="footer-brand"><Image src="/images/brand/logo.png" alt="Kundu Electronics logo" width={76} height={76} /><span>KUNDU<br />ELECTRONICS</span></Link>
            <p>Electronic components, project kits and technical support for students and hobbyists in Khulna.</p>
            <span className="footer-location">{business.locationLabel}</span>
            <div className="footer-alerts">
              <strong><T k="alerts.title" /></strong>
              <p>Get a message when prices drop or a part is back in stock.</p>
              <a className="button button-primary" href={`${business.contact.whatsappUrl}?text=${alertsMessage}`} target="_blank" rel="noopener noreferrer">Join on WhatsApp ↗</a>
            </div>
          </div>
          <div className="footer-links-column"><h2><T k="footer.explore" /></h2><a href={SHOP_PRODUCTS_URL}>Shop all</a><Link href="/shop/cart">Shopping cart</Link><Link href="/shop/wishlist">Wishlist</Link><Link href="/shop/account">My profile</Link><Link href="/shop/projects">Projects</Link><Link href="/shop/bulk-order">Bulk orders</Link><Link href="/shop/about">About the Founder</Link></div>
          <div className="footer-links-column"><h2><T k="footer.help" /></h2><Link href="/shop/faq">FAQ</Link><Link href="/shop/support">Support</Link><Link href="/shop/contact">Contact</Link><Link href="/shop/shipping-returns">Shipping &amp; returns</Link><Link href="/shop/feedback">Share feedback</Link><Link href="/shop/reviews">Customer reviews</Link><Link href="/shop/privacy">Privacy</Link><Link href="/shop/terms">Terms &amp; conditions</Link></div>
          <div className="footer-contact-column">
            <h2><T k="footer.contact" /></h2>
            <span className="footer-phone"><a href={`tel:${business.contact.publicPhone}`}>{business.contact.publicPhoneDisplay}</a><CopyButton value={business.contact.publicPhoneDisplay} /></span>
            <a href={`mailto:${business.contact.publicEmail}`}>{business.contact.publicEmail}</a>
            <a href={business.contact.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>
            <p>{business.contact.publicAddress} <a className="footer-directions" href={mapsDirectionsUrl()} target="_blank" rel="noopener noreferrer"><T k="common.directions" /> ↗</a></p>
            <p><T k="footer.hours" />: {business.contact.openingHours} <OpenStatusBadge /></p>
            <p className="footer-pay-label"><T k="footer.pay" /></p>
            <PaymentIcons methods={methods} />
          </div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} Kundu Electronics</span><span>Prices and stock are updated regularly and may change without notice.</span></div>
      </footer>
    </>
  );
}
