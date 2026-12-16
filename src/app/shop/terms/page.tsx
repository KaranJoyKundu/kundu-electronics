import type { Metadata } from "next";
import Link from "next/link";
import { business } from "@/config/business";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description: "Terms for browsing, ordering and using the Kundu Electronics storefront in Khulna, Bangladesh.",
};

export default function TermsPage() {
  return (
    <section className="container simple-page legal-page">
      <span className="section-kicker">STORE INFORMATION</span>
      <h1>Terms & conditions</h1>
      <p className="simple-lead">These terms explain the basic conditions for using the Kundu Electronics website and placing an order. Please read them together with our <Link href="/privacy">Privacy notice</Link> and <Link href="/shipping-returns">Shipping & returns policy</Link>.</p>

      <h2>Catalogue information</h2>
      <p>We make reasonable efforts to keep product names, images, technical details, prices and availability accurate. Product photographs may be representative where the exact batch or packaging differs. Please contact the shop if a specification or compatibility detail is important to your project before ordering.</p>

      <h2>Prices, stock and order acceptance</h2>
      <p>Prices are displayed in Bangladeshi taka (৳) and may change. Product availability can change before an order is confirmed. Submitting checkout details records an order request; the shop may need to confirm stock and order details before fulfilment. A pre-order or special-order item may have a separate availability estimate shown on its product or order page.</p>

      <h2>Payment</h2>
      <p>Available payment methods are shown during checkout. For manual bKash or Nagad payments, submitting a transaction reference does not mean payment is verified. The payment remains pending until an authorized shop administrator checks it. Never share a wallet PIN, password or one-time password with anyone.</p>

      <h2>Delivery, inspection and returns</h2>
      <p>Delivery options, estimates and inspection instructions are described in our <Link href="/shipping-returns">Shipping & returns policy</Link> and at checkout. Delivery estimates depend on address eligibility, stock confirmation and delivery capacity.</p>

      <h2>Responsible use</h2>
      <p>Use the website lawfully and do not attempt to interfere with its security, availability, accounts, payment process or other customers&apos; information. Product information is provided to help customers select components; customers remain responsible for checking electrical ratings, polarity, wiring and safe use in their own projects.</p>

      <h2>Contact</h2>
      <p>For questions about these terms or an order, contact {business.name} in {business.locationLabel} at <a href={`mailto:${business.contact.publicEmail}`}>{business.contact.publicEmail}</a> or <a href={`tel:${business.contact.publicPhone}`}>{business.contact.publicPhoneDisplay}</a>.</p>
      <p className="text-muted">These website terms are an operational summary for customer information and should be reviewed by the business owner before being treated as a complete legal agreement.</p>
    </section>
  );
}
