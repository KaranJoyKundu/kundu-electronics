"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/cart-provider";

/* Watches the cart count: bumps the header badge and shows a short toast when items are added. */
export function CartToast() {
  const { itemCount, hydrated } = useCart();
  const previous = useRef<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const before = previous.current;
    previous.current = itemCount;
    if (before === null || itemCount <= before) return;
    const badge = document.querySelector(".cart-count");
    badge?.classList.remove("is-bumped");
    void (badge as HTMLElement | null)?.offsetWidth;
    badge?.classList.add("is-bumped");
    const show = window.setTimeout(() => setMessage(`Added to cart (${itemCount} item${itemCount === 1 ? "" : "s"})`), 0);
    const hide = window.setTimeout(() => setMessage(null), 3200);
    return () => { window.clearTimeout(show); window.clearTimeout(hide); };
  }, [itemCount, hydrated]);

  if (!message) return null;
  return (
    <div className="k-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <Link href="/shop/cart">View cart</Link>
    </div>
  );
}
