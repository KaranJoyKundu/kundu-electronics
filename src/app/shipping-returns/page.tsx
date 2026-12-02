import type { Metadata } from "next";
export const metadata: Metadata = { title: "Shipping & returns", description: "Delivery options and inspection policy for Kundu Electronics orders." };
export default function ShippingReturnsPage() {
  return <section className="container simple-page">
    <span className="section-kicker">DELIVERY & AFTER-SALES</span>
    <h1>Shipping & returns</h1>
    <p className="simple-lead">Choose the delivery speed that suits you at checkout. Delivery times are estimates for eligible Khulna-area addresses and begin after the order and stock are confirmed.</p>
    <div className="admin-settings-grid">
      <article className="notice-panel"><strong>Fast delivery · ৳50</strong><p>Estimated delivery within 1–2 hours after order confirmation, subject to your address, stock availability and delivery capacity.</p></article>
      <article className="notice-panel"><strong>Standard delivery · Free</strong><p>৳0 delivery charge. Estimated delivery within 12–24 hours after order confirmation.</p></article>
    </div>
    <h2>Inspect your order at delivery</h2>
    <div className="notice-panel"><strong>Please check before accepting the delivery</strong><p>You may inspect the product, its visible condition, model and included items while the delivery person is present. If the item is damaged or incorrect, do not accept the delivery; contact Kundu Electronics immediately so the issue can be recorded before handover.</p><p>Because these are electronic components, change-of-mind returns or exchanges are not accepted after you have inspected and accepted the delivery. This policy does not limit any rights or remedies that cannot legally be excluded under applicable Bangladesh law.</p></div>
    <h2>Delivery notes</h2>
    <ul><li>Delivery estimates are not guaranteed appointment times.</li><li>Fast delivery is subject to address eligibility and confirmation by the shop.</li><li>Pre-order or out-of-stock items follow the stock-drop estimate shown on the product and order pages; the 1–2 hour option does not override a stock delay.</li><li>Keep your order number until the delivery is complete.</li></ul>
  </section>;
}
