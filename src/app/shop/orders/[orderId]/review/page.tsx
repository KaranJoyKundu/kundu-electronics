import Link from "next/link";
import { OrderReviewClient } from "@/components/orders/order-review-client";
import { SHOP_PRODUCTS_URL } from "@/config/links";

export default async function ReviewPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return (
    <main className="container simple-page account-page order-review-page">
      <div className="breadcrumb"><Link href="/shop">Home</Link><span>/</span><Link href={"/shop/orders/" + orderId}>Order status</Link><span>/</span><span>Review</span></div>
      <span className="section-kicker">CUSTOMER FEEDBACK</span>
      <h1>How was your order?</h1>
      <p>Leave a rating or optional feedback. Reviews are moderated before appearing publicly.</p>
      <OrderReviewClient orderId={orderId} customerName="Customer" />
      <section className="notice-panel">
        <p><Link href="/shop/reviews">See customer reviews on our website</Link>, or <a href="https://www.facebook.com/KunduElectronicsBD" target="_blank" rel="noopener noreferrer">visit our Facebook page</a>.</p>
        <a href={SHOP_PRODUCTS_URL}>Return to shop</a>
      </section>
    </main>
  );
}
