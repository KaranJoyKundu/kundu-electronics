"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Product } from "@/lib/catalog/types";
import type { PublicCheckoutConfig } from "@/data/storefront";
import { useCart } from "@/components/cart/cart-provider";
import { formatPriceBdt } from "@/lib/format";
import { resolveCartLinePrice } from "@/lib/catalog/cart-pricing";
import { parseCartProducts } from "@/lib/catalog/response";
import { business } from "@/config/business";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { SHOP_PRODUCTS_URL } from "@/config/links";

interface ProductRequest {
  ids: string;
}

interface CheckoutFormState {
  name: string; phone: string; email: string; addressLine1: string; addressLine2: string;
  area: string; city: string; postalCode: string; note: string; reference: string; suggestions: string;
}
type CheckoutPaymentChoice = "cash_on_delivery" | "online_payment";
type PaymentMethod = "bkash" | "nagad";
type SavedAddress = { id:string; label:string; recipient_name:string; phone:string; address_line_1:string; address_line_2:string|null; area:string|null; city:string; postal_code:string|null; delivery_zone_id:string|null; is_default:boolean };
interface CreatedOrder {
  orderId: string; orderNumber: string; orderStatus: string; stockStatus: string;
  subtotalBdt: number; deliveryChargeBdt: number; totalBdt: number;
}

const emptyForm: CheckoutFormState = {
  name: "", phone: "", email: "", addressLine1: "", addressLine2: "", area: "", city: "Khulna", postalCode: "", note: "", reference: "", suggestions: "",
};

function rowVariantLabel(product: Product | null, variantId: string | null): string | null {
  if (!product || !variantId) return null;
  return product.variants?.find((variant) => variant.id === variantId)?.name ?? "Unavailable option";
}

export function CartPageClient({ checkout }: { checkout: PublicCheckoutConfig }) {
  const { lines, hydrated, removeItem, setQuantity, clearCart } = useCart();
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [savedAddressId, setSavedAddressId] = useState("");
  const [zoneId, setZoneId] = useState(checkout.deliveryZones[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [paymentChoice, setPaymentChoice] = useState<CheckoutPaymentChoice>("cash_on_delivery");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(checkout.paymentMethods[0]?.method ?? "bkash");
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
  const [senderPhone, setSenderPhone] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const paymentIdempotency = useRef<{ signature: string; key: string } | null>(null);
  const [productLoad, setProductLoad] = useState<{
    request: ProductRequest;
    status: "success" | "error";
    products: Product[];
  } | null>(null);
  const idempotency = useRef<{ signature: string; key: string } | null>(null);
  const productIds = useMemo(() => [...new Set(lines.map((line) => line.productId))].sort(), [lines]);
  const productIdsKey = productIds.join(",");
  const productRequest = useMemo(() => ({ ids: productIdsKey }), [productIdsKey]);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    let active = true;
    void supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user || !active) return;
      const [profileResult, addressResult] = await Promise.all([
        supabase.from("customer_profiles").select("full_name,phone").eq("user_id", user.id).maybeSingle(),
        supabase.from("customer_addresses").select("id,label,recipient_name,phone,address_line_1,address_line_2,area,city,postal_code,delivery_zone_id,is_default").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      const addresses = (addressResult.data ?? []) as SavedAddress[];
      setSavedAddresses(addresses);
      const preferred = addresses.find((address) => address.is_default) ?? addresses[0];
      const profile = profileResult.data;
      if (preferred) {
        setSavedAddressId(preferred.id);
        setForm((current) => ({ ...current, name: current.name || profile?.full_name || preferred.recipient_name, phone: current.phone || profile?.phone || preferred.phone, email: current.email || user.email || "", addressLine1: current.addressLine1 || preferred.address_line_1, addressLine2: current.addressLine2 || preferred.address_line_2 || "", area: current.area || preferred.area || "", city: current.city || preferred.city, postalCode: current.postalCode || preferred.postal_code || "" }));
        if (preferred.delivery_zone_id && checkout.deliveryZones.some((zone) => zone.id === preferred.delivery_zone_id)) setZoneId(preferred.delivery_zone_id);
      } else if (profile) {
        setForm((current) => ({ ...current, name: current.name || profile.full_name, phone: current.phone || profile.phone, email: current.email || user.email || "" }));
      }
    }).catch(() => undefined);
    return () => { active = false; };
  }, [checkout.deliveryZones]);

  function applySavedAddress(addressId: string) {
    setSavedAddressId(addressId);
    const address = savedAddresses.find((item) => item.id === addressId);
    if (!address) return;
    setForm((current) => ({ ...current, name: address.recipient_name, phone: address.phone, addressLine1: address.address_line_1, addressLine2: address.address_line_2 || "", area: address.area || "", city: address.city, postalCode: address.postal_code || "" }));
    if (address.delivery_zone_id && checkout.deliveryZones.some((zone) => zone.id === address.delivery_zone_id)) setZoneId(address.delivery_zone_id);
    idempotency.current = null;
  }

  useEffect(() => {
    if (!hydrated || !productRequest.ids) return;

    const controller = new AbortController();
    const requestedKey = productRequest.ids;
    void fetch(`/shop/api/catalog/cart?ids=${encodeURIComponent(requestedKey)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Cart products could not be loaded");
        const payload: unknown = await response.json();
        const products = parseCartProducts(payload);
        if (!controller.signal.aborted) setProductLoad({ request: productRequest, status: "success", products });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || (cause instanceof Error && cause.name === "AbortError")) return;
        setProductLoad({ request: productRequest, status: "error", products: [] });
      });

    return () => controller.abort();
  }, [hydrated, productRequest]);

  const currentProductLoad = productLoad?.request === productRequest ? productLoad : null;
  const products = productIdsKey && currentProductLoad?.status === "success" ? currentProductLoad.products : [];
  const productsLoading = productIdsKey.length > 0 && currentProductLoad === null;
  const productsFailed = productIdsKey.length > 0 && currentProductLoad?.status === "error";
  // Cart lines are few; avoid memoizing against a freshly-created empty products array.
  const productById = new Map(products.map((product) => [product.id, product]));
  const cartRows = lines.map((line) => {
    const product = productById.get(line.productId) ?? null;
    const price = product ? resolveCartLinePrice(product.priceBdt, product.variants, line.variantId) : null;
    return { line, product, price };
  });
  const hasPreorderItems = cartRows.some(({ product }) => product?.orderable === true && (product.availability === "out_of_stock" || product.availability === "build_to_order"));
  const validRows = cartRows.filter((row) => !!row.product && row.product.published && row.product.orderable && row.price?.valid);
  const subtotal = validRows.reduce((sum, row) => sum + row.price!.priceBdt * row.line.quantity, 0);
  const selectedZone = checkout.deliveryZones.find((zone) => zone.id === zoneId);
  const selectedPaymentMethod = checkout.paymentMethods.find((item) => item.method === paymentMethod) ?? checkout.paymentMethods[0] ?? null;
  const estimatedTotal = subtotal + (selectedZone?.deliveryChargeBdt ?? 0);
  const everyItemOrderable = !productsLoading && !productsFailed && cartRows.length > 0
    && cartRows.every((row) => row.product?.orderable === true && row.product.published && row.price?.valid === true);
  const checkoutReady = checkout.checkoutEnabled && checkout.deliveryZones.length > 0;
  const cartEnquiryReady = cartRows.length > 0 && cartRows.every((row) => !!row.product && row.product.published);
  const cartEnquiryMessage = [
    "Hello Kundu Electronics, I would like to place this order request:",
    ...cartRows.map(({ line, product, price }) => {
      const productId = product?.sku || line.productId;
      const productName = product?.name ?? "Product unavailable";
      const variant = rowVariantLabel(product, line.variantId);
      const name = variant ? productName + " (" + variant + ")" : productName;
      const unit = price?.valid ? formatPriceBdt(price.priceBdt) : "Price to confirm";
      const lineTotal = price?.valid ? formatPriceBdt(price.priceBdt * line.quantity) : "To confirm";
      return productId + " - " + name + " - " + unit + " x " + line.quantity + " - " + lineTotal;
    }),
    "Delivery: " + (selectedZone ? selectedZone.name + " - " + formatPriceBdt(selectedZone.deliveryChargeBdt) : "Please confirm delivery option"),
    "Payment preference: " + (paymentChoice === "cash_on_delivery" ? "Cash on delivery" : paymentMethod === "bkash" ? "bKash" : "Nagad"),
    ...(form.name.trim() ? ["Customer: " + form.name.trim()] : []),
    ...(form.phone.trim() ? ["Phone: " + form.phone.trim()] : []),
    ...(form.addressLine1.trim() ? ["Address: " + [form.addressLine1, form.addressLine2, form.area, form.city, form.postalCode].filter(Boolean).join(", ")] : []),
    ...(form.note.trim() ? ["Order note: " + form.note.trim()] : []),
    ...(form.reference.trim() ? ["Reference: " + form.reference.trim()] : []),
    "Total: " + (cartRows.length > 0 && cartRows.every((row) => row.price?.valid) && selectedZone ? formatPriceBdt(estimatedTotal) : "To be confirmed by the shop"),
    ...(hasPreorderItems ? ["Out-of-stock items and project kits can be pre-ordered now. The next stock drop is expected in 7–14 days; online payment becomes available when that stock arrives."] : []),
    "Please confirm delivery details. No payment has been made.",
  ].join("\n");
  const cartEnquiryUrl = business.contact.whatsappUrl + "?text=" + encodeURIComponent(cartEnquiryMessage);

  function updateField(field: keyof CheckoutFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    idempotency.current = null;
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!everyItemOrderable || !selectedZone || !checkoutReady) {
      setError("An item in your cart is not eligible for online checkout yet. Its selling price or stock record may need reconciliation. Refresh the cart, or request confirmation from the shop.");
      return;
    }

    const customerNote = [
      form.note.trim() ? `Order note: ${form.note.trim()}` : "",
      form.reference.trim() ? `Reference: ${form.reference.trim()}` : "",
      form.suggestions.trim() ? `Suggestions: ${form.suggestions.trim()}` : "",
      `Payment preference: ${paymentChoice === "cash_on_delivery" ? "Cash on delivery" : "Online payment"}`,
    ].filter(Boolean).join("\n");
    const payload = {
      customer: {
        name: form.name, phone: form.phone, email: form.email || null,
        addressLine1: selectedZone?.deliveryChargeBdt === 0 ? (form.addressLine1.trim() || "Pocket Gate, KUET") : form.addressLine1, addressLine2: form.addressLine2 || null,
        area: form.area || null, city: form.city, postalCode: form.postalCode || null, note: customerNote,
      },
      items: validRows.map(({ line }) => ({ productId: line.productId, variantId: line.variantId, quantity: line.quantity })),
      deliveryZoneId: zoneId,
      paymentPreference: paymentChoice,
    };
    const signature = JSON.stringify(payload);
    const digestBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));
    const signatureDigest = Array.from(new Uint8Array(digestBuffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
    let stored: { signature: string; key: string } | null = null;
    try {
      const raw = sessionStorage.getItem("ke-checkout-idempotency-v1");
      stored = raw ? JSON.parse(raw) as { signature: string; key: string } : null;
    } catch { stored = null; }
    if (stored?.signature === signatureDigest && /^[0-9a-f-]{36}$/i.test(stored.key)) {
      idempotency.current = stored;
    } else if (!idempotency.current || idempotency.current.signature !== signatureDigest) {
      idempotency.current = { signature: signatureDigest, key: crypto.randomUUID() };
    }
    try { sessionStorage.setItem("ke-checkout-idempotency-v1", JSON.stringify(idempotency.current)); } catch { /* The request still has in-memory retry protection. */ }

    setSubmitting(true);
    try {
      const response = await fetch("/shop/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...payload, idempotencyKey: idempotency.current.key }),
      });
      const result = await response.json() as Partial<CreatedOrder> & { error?: string };
      if (!response.ok || !result.orderId || !result.orderNumber || !result.orderStatus
        || !Number.isSafeInteger(result.totalBdt) || !Number.isSafeInteger(result.subtotalBdt)
        || !Number.isSafeInteger(result.deliveryChargeBdt)) {
        setError(result.error ?? "Your order could not be created. Please try again.");
        return;
      }
      const order: CreatedOrder = {
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        orderStatus: result.orderStatus,
        stockStatus: result.stockStatus ?? "pending_confirmation",
        subtotalBdt: result.subtotalBdt as number,
        deliveryChargeBdt: result.deliveryChargeBdt as number,
        totalBdt: result.totalBdt as number,
      };
      if (paymentChoice === "online_payment" && order.orderStatus === "awaiting_payment") {
        setCreatedOrder(order);
        setSenderPhone(form.phone);
        setTransactionReference("");
        setPaymentError("");
        return;
      }
      clearCart();
      try { sessionStorage.removeItem("ke-checkout-idempotency-v1"); } catch { /* Ignore unavailable browser storage. */ }
      router.push(`/orders/${order.orderId}?payment=${paymentChoice}`);
    } catch {
      setError("A network error occurred. Your order may not have been submitted. Retry this same checkout to safely reuse its idempotency key.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitOnlinePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!createdOrder || createdOrder.orderStatus !== "awaiting_payment" || !selectedPaymentMethod) return;
    setPaymentError("");
    const payload = { method: paymentMethod, senderPhone: senderPhone.trim(), transactionReference: transactionReference.trim() };
    const signature = JSON.stringify(payload);
    const digestBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));
    const signatureDigest = Array.from(new Uint8Array(digestBuffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const storageKey = `ke-payment-idempotency-v1:${createdOrder.orderId}`;
    let stored: { signature: string; key: string } | null = null;
    try {
      const raw = sessionStorage.getItem(storageKey);
      stored = raw ? JSON.parse(raw) as { signature: string; key: string } : null;
    } catch { stored = null; }
    if (stored?.signature === signatureDigest && /^[0-9a-f-]{36}$/i.test(stored.key)) {
      paymentIdempotency.current = stored;
    } else if (!paymentIdempotency.current || paymentIdempotency.current.signature !== signatureDigest) {
      paymentIdempotency.current = { signature: signatureDigest, key: crypto.randomUUID() };
    }
    try { sessionStorage.setItem(storageKey, JSON.stringify(paymentIdempotency.current)); } catch { /* The request still has in-memory retry protection. */ }

    setPaymentSubmitting(true);
    try {
      const response = await fetch(`/shop/api/orders/${createdOrder.orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...payload, idempotencyKey: paymentIdempotency.current.key }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) {
        setPaymentError(result.error ?? "The transaction reference could not be submitted. Please check it and try again.");
        return;
      }
      clearCart();
      try {
        sessionStorage.removeItem("ke-checkout-idempotency-v1");
        sessionStorage.removeItem(storageKey);
      } catch { /* Ignore unavailable browser storage. */ }
      router.push(`/orders/${createdOrder.orderId}`);
    } catch {
      setPaymentError("A network error occurred. Retry the same transaction reference to safely reuse its submission key.");
    } finally {
      setPaymentSubmitting(false);
    }
  }

  if (!hydrated) return <section className="cart-content"><p>Loading your cart…</p></section>;
  if (lines.length === 0) {
    return <div className="empty-cart"><span className="empty-cart-mark">＋</span><h2>Your cart is empty.</h2><p>Browse the verified catalogue and add products to your cart.</p><a href={SHOP_PRODUCTS_URL} className="button button-primary">Continue shopping</a></div>;
  }

  return (
    <div className="cart-content">
      <div className="cart-layout">
        <section className="cart-items" aria-label="Cart items">
          {cartRows.map(({ line, product, price }) => (
            <article className="cart-row" key={`${line.productId}:${line.variantId ?? ""}`}>
              <div className="cart-row-copy">
                <strong>{product?.name ?? (productsLoading ? "Checking product…" : "Product no longer available")}</strong>
                {product?.sku ? <span>SKU: {product.sku}</span> : null}
                {product?.orderable === true && (product.availability === "out_of_stock" || product.availability === "build_to_order") ? <span>Pre-order · next stock drop expected in 7–14 days</span> : null}
                {rowVariantLabel(product, line.variantId) ? <span>Option: {rowVariantLabel(product, line.variantId)}</span> : null}
                {product && price?.valid ? <span>{formatPriceBdt(price.priceBdt)} each</span> : product?.priceBdt === null ? <span>Price on request , confirm with the shop</span> : <span>{productsFailed ? "Product details could not be loaded. Retry the page." : "This product option is unavailable. Remove it before checkout."}</span>}
              </div>
              <div className="cart-row-actions">
                <label>Quantity <input type="number" min="1" max="99" value={line.quantity} disabled={!product} onChange={(event) => setQuantity(line.productId, Number(event.target.value), line.variantId)} /></label>
                <strong>{product && price?.valid ? formatPriceBdt(price.priceBdt * line.quantity) : ","}</strong>
                <button type="button" className="text-button" onClick={() => removeItem(line.productId, line.variantId)}>Remove</button>
              </div>
            </article>
          ))}
          <div className="cart-items-footer"><button type="button" className="text-button" onClick={clearCart}>Clear cart</button><a href={SHOP_PRODUCTS_URL}>Continue shopping</a></div>
        </section>

        <aside className="cart-summary">
          <h2>{checkoutReady ? "Order summary" : "Enquiry summary"}</h2>
          <div><span>{checkoutReady ? "Estimated subtotal" : "Prices"}</span><strong>{checkoutReady ? formatPriceBdt(subtotal) : "To be confirmed"}</strong></div>
          <div><span>Delivery</span><strong>{checkoutReady && selectedZone ? formatPriceBdt(selectedZone.deliveryChargeBdt) : "To be confirmed"}</strong></div>
          <div className="cart-summary-total"><span>{checkoutReady ? "Estimated total" : "Final total"}</span><strong>{checkoutReady ? formatPriceBdt(estimatedTotal) : "After shop confirmation"}</strong></div>
          <p>{checkoutReady ? "Final prices and delivery charge are recalculated by the server from the live database when you place the order." : "This is an enquiry only. The shop will confirm prices, stock and delivery before any order is accepted."}{hasPreorderItems ? " Pre-order items can be ordered now; the next stock drop is expected in 7–14 days. Online payment opens when the stock arrives." : ""}</p>
        </aside>
      </div>

      <section id="checkout-section" className="checkout-section">
        <span className="section-kicker">SECURE ORDER CREATION</span>
        <h2>Place your order</h2>
        {!checkoutReady ? (
          <div className="notice-panel">
            <strong>Website order checkout is unavailable in this session</strong>
            <p>You can still send the complete cart on WhatsApp or call the shop. Online payment is not collected; the shop confirms stock and delivery before arranging payment.</p>
            {cartEnquiryReady ? <Link className="button button-primary" href={cartEnquiryUrl} target="_blank" rel="noopener noreferrer">Send order on WhatsApp ↗</Link> : <p>Load or remove unavailable cart items before sending a complete enquiry.</p>}
          </div>
        ) : createdOrder ? (
            <form className="checkout-form checkout-payment-step" onSubmit={submitOnlinePayment}>
              <div className="payment-ready-panel">
                <span className="section-kicker">ORDER {createdOrder.orderNumber}</span>
                <h3>Your order is ready for payment</h3>
                <div className="cart-summary-total"><span>Confirmed order total</span><strong>{formatPriceBdt(createdOrder.totalBdt)}</strong></div>
                <p>Send the exact amount shown above to the selected wallet number. Keep enough balance to cover any applicable bKash/Nagad service or transfer charge shown in your app. Do not subtract the fee from the order amount.</p>
              </div>
              {selectedPaymentMethod ? (
                <div className="payment-instructions">
                  <strong>Send money using {selectedPaymentMethod.method === "bkash" ? "bKash" : "Nagad"}</strong>
                  <span className="receiving-number">{selectedPaymentMethod.receivingNumber}</span>
                  <p>{selectedPaymentMethod.instructions}</p>
                  <p>Order amount: <strong>{formatPriceBdt(createdOrder.totalBdt)}</strong></p>
                </div>
              ) : null}
              <div className="checkout-payment-provider-grid" role="radiogroup" aria-label="Choose online payment provider">
                {checkout.paymentMethods.map((item) => (
                  <label className={`checkout-payment-provider ${paymentMethod === item.method ? "is-selected" : ""}`} key={item.method}>
                    <input type="radio" name="paymentProviderAfterOrder" value={item.method} checked={paymentMethod === item.method}
                      onChange={() => { setPaymentMethod(item.method); paymentIdempotency.current = null; }} />
                    <span><strong>{item.method === "bkash" ? "bKash" : "Nagad"}</strong><small>{item.receivingNumber}</small></span>
                  </label>
                ))}
              </div>
              <div className="checkout-fields">
                <label>Sender mobile number
                  <input required type="tel" maxLength={32} value={senderPhone} onChange={(event) => { setSenderPhone(event.target.value); paymentIdempotency.current = null; }} />
                </label>
                <label>Transaction ID / TrxID
                  <input required minLength={4} maxLength={100} value={transactionReference}
                    onChange={(event) => { setTransactionReference(event.target.value); paymentIdempotency.current = null; }}
                    placeholder="Enter the transaction ID from your app" />
                </label>
              </div>
              {paymentError ? <p className="form-error" role="alert">{paymentError}</p> : null}
              <button className="button button-primary" type="submit" disabled={paymentSubmitting || !selectedPaymentMethod || !senderPhone.trim() || transactionReference.trim().length < 4}>
                {paymentSubmitting ? "Submitting payment details…" : "Submit transaction ID"}
              </button>
              <p className="checkout-disclaimer">Your reference will be recorded as pending verification. The order is not marked as paid until the shop checks the transaction.</p>
            </form>
          ) : (
            <>
            <p className="checkout-account-hint"><Link href="/shop/account/login?next=%2Fshop%2Fcart">Sign in or create an account</Link> to autofill saved details. Guest checkout remains available.</p>
            <form className="checkout-form" onSubmit={placeOrder}>
              <div className="checkout-fields">
                {savedAddresses.length > 0 ? <label>Saved delivery address
                  <select value={savedAddressId} onChange={(event) => applySavedAddress(event.target.value)}><option value="">Enter address manually</option>{savedAddresses.map((address) => <option key={address.id} value={address.id}>{address.label} · {address.city}</option>)}</select>
                </label> : null}
                <label>Recipient name<input required maxLength={160} value={form.name} onChange={(e) => updateField("name", e.target.value)} /></label>
                <label>Phone number<input required type="tel" maxLength={32} value={form.phone} onChange={(e) => updateField("phone", e.target.value)} /></label>
                <label>Email (optional)<input type="email" maxLength={254} value={form.email} onChange={(e) => updateField("email", e.target.value)} /></label>
                <label>{selectedZone?.deliveryChargeBdt === 0 ? "Delivery address (not needed for KUET pickup)" : "Address line 1"}<input required={selectedZone?.deliveryChargeBdt !== 0} maxLength={220} value={form.addressLine1} onChange={(e) => updateField("addressLine1", e.target.value)} placeholder={selectedZone?.deliveryChargeBdt === 0 ? "Pocket Gate, KUET will be used for pickup" : "Street, building or room"} /></label>
                <label>Address line 2 (optional)<input maxLength={220} value={form.addressLine2} onChange={(e) => updateField("addressLine2", e.target.value)} /></label>
                <label>Area (optional)<input maxLength={120} value={form.area} onChange={(e) => updateField("area", e.target.value)} /></label>
                <label>City<input required maxLength={120} value={form.city} onChange={(e) => updateField("city", e.target.value)} /></label>
                <label>Postal code (optional)<input maxLength={24} value={form.postalCode} onChange={(e) => updateField("postalCode", e.target.value)} /></label>
                <div className="delivery-speed-field">
                  <span className="delivery-speed-label">Choose delivery location</span>
                  <div className="delivery-speed-choices" role="group" aria-label="Delivery or pickup">
                    {checkout.deliveryZones.map((zone) => {
                      const fast = zone.code === "urgent-30m-1h";
                      return (
                        <button
                          className={`delivery-speed-choice ${fast ? "delivery-speed-urgent" : "delivery-speed-standard"} ${zoneId === zone.id ? "is-selected" : ""}`}
                          type="button"
                          key={zone.id}
                          aria-pressed={zoneId === zone.id}
                          onClick={() => { setZoneId(zone.id); idempotency.current = null; }}
                        >
                          <span className="delivery-speed-choice-heading"><strong>{zone.deliveryChargeBdt === 0 ? "KUET pickup" : zone.deliveryChargeBdt === 50 ? "KUET home delivery" : zone.name}</strong><b>{formatPriceBdt(zone.deliveryChargeBdt)}</b></span>
                          <span>{zone.deliveryChargeBdt === 0 ? "Collect from Pocket Gate, KUET, Khulna" : zone.deliveryChargeBdt === 50 ? "Delivery to an address inside KUET" : zone.name}</span>
                          <small>{zone.deliveryChargeBdt === 0 ? "Free pickup · no delivery charge" : zone.deliveryChargeBdt === 50 ? "৳50 · KUET-area home delivery" : "Delivery fee confirmed at checkout"}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <fieldset className="checkout-payment-mode">
                  <legend>Payment method</legend>
                  <label className={paymentChoice === "cash_on_delivery" ? "checkout-payment-choice is-selected" : "checkout-payment-choice"}>
                    <input type="radio" name="checkoutPaymentChoice" value="cash_on_delivery"
                      checked={paymentChoice === "cash_on_delivery"}
                      onChange={() => { setPaymentChoice("cash_on_delivery"); idempotency.current = null; }} />
                    <span><strong>Cash on delivery</strong><small>{hasPreorderItems ? "Reserve from the next stock drop; pay when your order arrives." : "Pay when your order arrives."}</small></span>
                  </label>
                  <label className={paymentChoice === "online_payment" ? "checkout-payment-choice is-selected" : "checkout-payment-choice"}>
                    <input type="radio" name="checkoutPaymentChoice" value="online_payment"
                      checked={paymentChoice === "online_payment"} disabled={checkout.paymentMethods.length === 0}
                      onChange={() => { setPaymentChoice("online_payment"); idempotency.current = null; }} />
                    <span><strong>Online payment</strong><small>{checkout.paymentMethods.length ? (hasPreorderItems ? "Pre-order now; online payment opens when the next stock drop arrives." : "Pay by bKash or Nagad and submit your TrxID.") : "Online payment is not currently configured."}</small></span>
                  </label>
                </fieldset>
                {paymentChoice === "online_payment" && checkout.paymentMethods.length > 0 ? (
                  <div className="checkout-payment-preview">
                    <strong>{hasPreorderItems ? "Payment after the next stock drop" : "Online payment details"}</strong>
                    <p>{hasPreorderItems
                      ? "This cart includes one or more pre-order items. Place your order now to reserve them from the next stock drop, expected in 7–14 days. Do not send a bKash/Nagad transfer yet. We will show the payment number, instructions and TrxID form here when the stock arrives. In-stock-only orders can be paid immediately."
                      : "Choose bKash or Nagad below. After you place the order, we will show the final server-calculated amount and the transaction ID field."}</p>
                    {!hasPreorderItems ? (
                      <>
                        <div className="checkout-payment-provider-grid" role="radiogroup" aria-label="Choose bKash or Nagad">
                          {checkout.paymentMethods.map((item) => (
                            <label className={`checkout-payment-provider ${paymentMethod === item.method ? "is-selected" : ""}`} key={item.method}>
                              <input type="radio" name="paymentProvider" value={item.method} checked={paymentMethod === item.method}
                                onChange={() => { setPaymentMethod(item.method); idempotency.current = null; }} />
                              <span><strong>{item.method === "bkash" ? "bKash" : "Nagad"}</strong><small>{item.receivingNumber}</small></span>
                            </label>
                          ))}
                        </div>
                        {selectedPaymentMethod ? <p className="checkout-payment-instruction-copy">{selectedPaymentMethod.instructions}</p> : null}
                        <p className="checkout-disclaimer">Keep enough wallet balance for the exact order total and any applicable service/transfer charge shown in your app. Do not deduct the charge from the amount sent to us.</p>
                      </>
                    ) : null}
                  </div>
                ) : null}
                <label>Order note (optional)<textarea maxLength={500} value={form.note} onChange={(e) => updateField("note", e.target.value)} rows={3} /></label>
                <label>Reference (optional)<input maxLength={160} value={form.reference} onChange={(e) => updateField("reference", e.target.value)} placeholder="Who referred you or where did you find us?" /></label>
                <label className="checkout-note">Suggestions / feedback (optional)<textarea maxLength={500} value={form.suggestions} onChange={(e) => updateField("suggestions", e.target.value)} rows={3} placeholder="What could we have done better?" /></label>
              </div>
              {!everyItemOrderable ? <p className="form-error">One or more items cannot be checked out online yet. This may mean the selling price is unconfirmed or its inventory record needs reconciliation. Refresh the cart or request a price/availability confirmation from the shop.</p> : null}
              {error ? <p className="form-error" role="alert">{error}</p> : null}
              <div className="checkout-order-actions">
                <button className="button button-primary" type="submit" disabled={submitting || productsLoading || productsFailed || !everyItemOrderable || !selectedZone || (paymentChoice === "online_payment" && !selectedPaymentMethod)}>
                  {submitting ? "Saving your order…" : hasPreorderItems ? (paymentChoice === "online_payment" ? "Order from Website · pay after restock" : "Order from Website · pre-order") : paymentChoice === "online_payment" ? "Order from Website · continue to payment" : "Order from Website"}
                </button>
                <Link className="button button-outline" href={cartEnquiryUrl} target="_blank" rel="noopener noreferrer">Order from WhatsApp ↗</Link>
              </div>
              <p className="checkout-disclaimer">Product prices and delivery charges are recalculated by the server. Pre-order items can be ordered now; the next stock drop is expected in 7–14 days and online payment opens when it arrives. In-stock-only orders can be paid immediately. Online payment references remain pending until the shop verifies the transfer.</p>
            </form>
            </>
        )}
      </section>
    </div>
  );
}
