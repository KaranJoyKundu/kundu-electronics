import Link from "next/link";
import { business } from "@/config/business";
import { getPublicCheckoutConfig } from "@/data/storefront";

export async function HomeContactSection() {
  const checkout = await getPublicCheckoutConfig();
  const paymentNames = checkout.paymentMethods.map((method) => method.method === "bkash" ? "bKash" : "Nagad");
  const paymentLabel = ["Cash on delivery", ...paymentNames].join(", ");

  return (
    <section className="home-contact-band" aria-label="Pickup, payment and contact information">
      <div className="home-service-strip">
        <div className="container home-service-grid">
          <div><strong>Pickup</strong><span>Pocket Gate, KUET, Khulna</span></div>
          <div><strong>Opening hours</strong><span>{business.contact.openingHours}</span></div>
          <div><strong>Payment</strong><span>{paymentLabel}</span></div>
          <div><strong>Delivery</strong><span>Khulna-area delivery options shown at checkout</span></div>
          <div><strong>At delivery</strong><span>Check your order before accepting it</span></div>
        </div>
      </div>
      <div className="container home-contact-cta">
        <div className="home-contact-copy">
          <h2>Looking for a part?</h2>
          <p>Send us the part number, a photo or your project details. We will help you find the right component and check availability.</p>
        </div>
        <div className="home-contact-actions">
          <a className="button button-dark" href={business.contact.whatsappUrl} target="_blank" rel="noreferrer">WhatsApp us <span aria-hidden="true">→</span></a>
          <Link className="text-link" href="/shop/contact">Contact details <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-contact-meta">
          <a href={"tel:" + business.contact.publicPhone}>{business.contact.publicPhoneDisplay}</a>
          <span>{business.contact.publicAddress}</span>
          <a href={"mailto:" + business.contact.publicEmail}>{business.contact.publicEmail}</a>
        </div>
      </div>
    </section>
  );
}
