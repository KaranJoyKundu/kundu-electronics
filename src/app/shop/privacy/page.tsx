import type { Metadata } from "next";
import { business } from "@/config/business";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Kundu Electronics handles customer account, contact and order information.",
};

export default function PrivacyPage() {
  return (
    <section className="container simple-page">
      <span className="section-kicker">CUSTOMER INFORMATION</span>
      <h1>Privacy notice</h1>
      <p className="simple-lead">This notice explains how Kundu Electronics handles information when you browse the catalogue, contact the shop or place an order.</p>

      <h2>Information we collect</h2>
      <ul>
        <li>Contact and delivery details you provide, such as your name, phone number, email address and delivery address.</li>
        <li>Order information, including products, quantities, prices, delivery choice, order status, referral/reference notes and suggestions you choose to submit.</li>
        <li>For manual bKash or Nagad transfers, the payment method, sender phone number and transaction reference you submit. Payment references remain unverified until the shop checks the receiving account.</li>
        <li>Customer account information used for email sign-in and access to your order history.</li>
        <li>Basic technical information required to operate and secure the website, such as request, session and security logs.</li>
      </ul>

      <h2>How we use information</h2>
      <ul>
        <li>To process enquiries, prepare and deliver orders, contact you about stock, payment and fulfilment, and provide customer support.</li>
        <li>To verify manual payments, prevent duplicate or fraudulent orders, protect accounts and maintain order records.</li>
        <li>To operate, troubleshoot and improve the storefront and its security.</li>
      </ul>

      <h2>Service providers and order notifications</h2>
      <p>The website is hosted by Vercel and uses Supabase for database, account sign-in and related application services. To manage orders, order details may also be sent to the shop owner&apos;s private Telegram notification chat. These services process information on behalf of the shop so the website and order workflow can operate.</p>
      <p>We do not ask for or store your bKash/Nagad PIN, wallet password, card number or banking password. Never send those credentials to the shop.</p>

      <h2>Cookies and browser storage</h2>
      <p>Sign-in sessions use necessary authentication cookies. The shopping cart may be stored in your browser so it remains available while you use the website. Clearing browser storage or cookies may sign you out or clear the locally stored cart.</p>

      <h2>Sharing and protection</h2>
      <p>We do not sell customer personal information. Access to order and account information is restricted to the shop&apos;s owner-controlled administration and the service providers needed to run the website. We use access controls and server-side checks, but no internet service can promise absolute security.</p>

      <h2>Your choices and requests</h2>
      <p>You can browse the catalogue and place a guest order without creating a customer account. You may contact us to request access to or correction of information associated with your order, or to ask a privacy question. We may need to retain transaction and order records for legitimate business, security or legal purposes.</p>
      <p><a href={`mailto:${business.contact.publicEmail}`}>{business.contact.publicEmail}</a> · <a href={`tel:${business.contact.publicPhone}`}>{business.contact.publicPhoneDisplay}</a></p>

      <h2>Contact</h2>
      <p>{business.name}, {business.locationLabel}. For privacy questions, contact the shop using the details above.</p>
      <p className="text-muted">This notice describes the current website workflow. It is not a promise that every request can be fulfilled where retention or applicable law requires otherwise.</p>
    </section>
  );
}
