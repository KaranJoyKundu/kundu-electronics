"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { compressAvatarImage } from "@/lib/account/compress-avatar";

type Profile = { user_id: string; full_name: string; phone: string; avatar_path: string | null };
type Address = { id: string; label: string; recipient_name: string; phone: string; address_line_1: string; address_line_2: string | null; area: string | null; city: string; postal_code: string | null; delivery_zone_id: string | null; is_default: boolean };
type Order = { id: string; order_number: string; created_at: string; total_bdt: number; order_status: string; fulfilment_status: string; payment_status: string };
type Review = { id: string; rating: number; review_text: string | null; status: string; created_at: string };
type Zone = { id: string; name: string };
const emptyAddress = (name = "", phone = "") => ({ label: "Home", recipient_name: name, phone, address_line_1: "", address_line_2: "", area: "", city: "Khulna", postal_code: "", delivery_zone_id: "" });

export function AccountProfileClient({ userId, email }: { userId: string; email: string }) {
  const client = createBrowserSupabaseClient();
  const db = client;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [addr, setAddr] = useState(emptyAddress());

  const load = useCallback(async () => {
    if (!db) { setError("Customer account services are unavailable. Please try again later."); setLoading(false); return; }
    setLoading(true);
    const claimResult = await db.rpc("claim_orders_for_verified_email");
    const results = await Promise.all([
      db.from("customer_profiles").select("user_id,full_name,phone,avatar_path").eq("user_id", userId).maybeSingle(),
      db.from("customer_addresses").select("id,label,recipient_name,phone,address_line_1,address_line_2,area,city,postal_code,delivery_zone_id,is_default").eq("user_id", userId).order("is_default", { ascending: false }),
      db.from("delivery_zones").select("id,name").eq("is_enabled", true).order("name", { ascending: true }),
      db.from("orders").select("id,order_number,created_at,total_bdt,order_status,fulfilment_status,payment_status").eq("customer_user_id", userId).order("created_at", { ascending: false }).limit(50),
      db.from("customer_reviews").select("id,rating,review_text,status,created_at").eq("customer_user_id", userId).order("created_at", { ascending: false }).limit(20),
    ]);
    const [p, a, z, o, r] = results;
    const failed = results.flatMap((result, index) => result.error ? [[["profile", "saved addresses", "delivery options", "orders", "reviews"][index], result.error.message]] : []);
    if (claimResult.error) failed.push(["order linking", claimResult.error.message]);
    setError(failed.length ? failed.map(([section, message]) => section + ": " + message).join(" · ") : "");
    setProfile(p.data as Profile | null);
    const { data: authData } = await db.auth.getUser();
    const metadataName = typeof authData.user?.user_metadata?.full_name === "string" ? authData.user.user_metadata.full_name : typeof authData.user?.user_metadata?.name === "string" ? authData.user.user_metadata.name : "";
    const metadataPhone = typeof authData.user?.user_metadata?.phone === "string" ? authData.user.user_metadata.phone : "";
    setName(p.data?.full_name || metadataName);
    setPhone(p.data?.phone || metadataPhone);
    setAddresses((a.data || []) as Address[]);
    setZones((z.data || []) as Zone[]);
    setOrders((o.data || []) as Order[]);
    setReviews((r.data || []) as Review[]);
    setLoading(false);
  }, [db, userId]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => { if (!cancelled) return load(); });
    return () => { cancelled = true; };
  }, [load]);

  if (!db) return <p className="account-empty-state">Customer account services are unavailable. Please try again later.</p>;

  const currentOrders = orders.filter((order) => order.order_status !== "cancelled" && order.fulfilment_status !== "delivered");
  const avatarUrl = profile?.avatar_path ? "/shop/api/account/avatar?path=" + encodeURIComponent(profile.avatar_path) : null;

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db) { setError("Customer account services are unavailable. Please try again later."); return; }
    setError("");
    setNotice("");
    if (name.trim().length < 2 || phone.trim().length < 5) {
      setError("Enter your full name and a valid phone number.");
      return;
    }
    setBusy(true);
    try {
      let avatarPath = profile?.avatar_path || null;
      if (avatar) {
        const compressedAvatar = await compressAvatarImage(avatar);
        const formData = new FormData();
        formData.set("avatar", compressedAvatar);
        const response = await fetch("/shop/api/account/avatar", { method: "POST", body: formData });
        const result = await response.json() as { path?: string; error?: string };
        if (!response.ok || !result.path) {
          setError(result.error || "Photo upload failed. Please try another image.");
          return;
        }
        avatarPath = result.path;
      }
      const { error: saveError } = await db.from("customer_profiles").upsert(
        { user_id: userId, full_name: name.trim(), phone: phone.trim(), avatar_path: avatarPath },
        { onConflict: "user_id" },
      );
      if (saveError) {
        setError("Profile could not be saved: " + saveError.message);
        return;
      }
      setNotice(avatar ? "Your profile has been saved. The photo was compressed before upload." : "Your profile has been saved.");
      setAvatar(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong while saving your profile.");
    } finally {
      setBusy(false);
    }
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db) { setError("Customer account services are unavailable. Please try again later."); return; }
    setError("");
    setNotice("");
    setBusy(true);
    const data = {
      user_id: userId, label: addr.label.trim(), recipient_name: addr.recipient_name.trim(),
      phone: addr.phone.trim(), address_line_1: addr.address_line_1.trim(),
      address_line_2: addr.address_line_2.trim() || null, area: addr.area.trim() || null,
      city: addr.city.trim(), postal_code: addr.postal_code.trim() || null,
      delivery_zone_id: addr.delivery_zone_id || null,
    };
    const result = editId
      ? await db.from("customer_addresses").update(data).eq("id", editId)
      : await db.from("customer_addresses").insert(data);
    setBusy(false);
    if (result.error) { setError("Address could not be saved: " + result.error.message); return; }
    setAdding(false);
    setEditId(null);
    setNotice("Your address has been saved.");
    setAddr(emptyAddress(name, phone));
    await load();
  }

  async function setDefault(id: string) {
    if (!db) { setError("Customer account services are unavailable. Please try again later."); return; }
    const { error: updateError } = await db.rpc("set_customer_default_address", { p_address_id: id });
    if (updateError) setError("Could not update the default address: " + updateError.message);
    else { setNotice("Default address updated."); await load(); }
  }

  async function deleteAddress(id: string) {
    if (!db) { setError("Customer account services are unavailable. Please try again later."); return; }
    if (!window.confirm("Delete this saved address?")) return;
    const { error: deleteError } = await db.from("customer_addresses").delete().eq("id", id);
    if (deleteError) setError("Address could not be deleted: " + deleteError.message);
    else { setNotice("Address deleted."); await load(); }
  }

  function editAddress(address: Address) {
    setEditId(address.id);
    setAddr({
      label: address.label, recipient_name: address.recipient_name, phone: address.phone,
      address_line_1: address.address_line_1, address_line_2: address.address_line_2 || "",
      area: address.area || "", city: address.city, postal_code: address.postal_code || "",
      delivery_zone_id: address.delivery_zone_id || "",
    });
    setAdding(true);
  }

  return (
    <div className="account-dashboard">
      <div className="account-dashboard-intro">
        <div><span className="section-kicker">YOUR CUSTOMER SPACE</span><h2>Account overview</h2><p>Your details, delivery addresses and every order , together in one place.</p></div>
        <div className="account-member-chip"><span className="account-member-dot" /> Signed in as <strong>{email}</strong></div>
      </div>
      {error && <div className="account-alert" role="alert"><span>{error}</span><button type="button" onClick={() => void load()}>Try again</button></div>}
      {notice && <p className="account-notice" role="status">{notice}</p>}
      <div className="account-profile-grid">
        <section className="account-panel account-profile-card">
          <div className="account-panel-heading"><div><span className="account-overline">PERSONAL DETAILS</span><h2>Your profile</h2></div><span className="account-panel-icon">01</span></div>
          <div className="account-profile-identity">
            <div className="account-avatar">{avatarUrl ? <img src={avatarUrl} alt="Your profile" /> : <span>{(name.trim() || email).slice(0, 1).toUpperCase()}</span>}</div>
            <div><strong>{name || "Add your name"}</strong><span>{email}</span></div>
          </div>
          <form className="account-form" onSubmit={saveProfile}>
            <label>Full name<input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" /></label>
            <label>Phone number<input required maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+880 1XXXXXXXXX" /></label>
            <label className="account-file-label">Profile photo<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setAvatar(event.target.files?.[0] || null)} /><small>{avatar ? `${avatar.name} · ${(avatar.size / (1024 * 1024)).toFixed(1)} MB · will be compressed` : "JPG, PNG, WebP or AVIF · large photos are compressed before upload"}</small></label>
            <button className="button button-primary" disabled={busy}>{busy ? "Saving your profile…" : "Save changes"}</button>
          </form>
          <button type="button" className="account-signout" onClick={() => { void db.auth.signOut().then(() => window.location.assign("/shop")); }}>Sign out of your account <span>↗</span></button>
        </section>
        <div className="account-summary-column">
          <section className="account-stat-card"><span className="account-overline">IN PROGRESS</span><strong>{currentOrders.length.toString().padStart(2, "0")}</strong><p>Current orders</p><a href="#account-current-orders">View order status ↗</a></section>
          <section className="account-stat-card account-stat-card-soft"><span className="account-overline">SAVED FOR LATER</span><strong>{addresses.length.toString().padStart(2, "0")}</strong><p>Delivery addresses</p><a href="#account-addresses">Manage addresses ↗</a></section>
          <section className="account-help-card"><span className="account-overline">NEED A HAND?</span><h3>We’re here to help.</h3><p>Questions about an order or a component? Get in touch with Kundu Electronics.</p><a href="/shop/support">Visit support ↗</a></section>
        </div>
      </div>
      <section className="account-panel account-wide-panel" id="account-addresses">
        <div className="account-panel-heading"><div><span className="account-overline">DELIVERY DETAILS</span><h2>Saved addresses</h2></div><button type="button" className="button button-secondary" onClick={() => { setEditId(null); setAddr(emptyAddress(name, phone)); setAdding(true); }}>+ Add address</button></div>
        {addresses.length === 0 && !adding && <p className="account-empty-state">No saved addresses yet. Add one to make your next checkout quicker.</p>}
        <div className="account-address-grid">{addresses.map((address) => <article className="account-address-card" key={address.id}><div className="account-address-top"><h3>{address.label}</h3>{address.is_default && <span className="account-default-tag">DEFAULT</span>}</div><strong>{address.recipient_name}</strong><p>{address.phone}<br />{address.address_line_1}{address.address_line_2 ? ", " + address.address_line_2 : ""}<br />{[address.area, address.city, address.postal_code].filter(Boolean).join(", ")}</p><div className="account-actions"><button type="button" onClick={() => editAddress(address)}>Edit</button>{!address.is_default && <button type="button" onClick={() => void setDefault(address.id)}>Make default</button>}<button type="button" onClick={() => void deleteAddress(address.id)}>Delete</button></div></article>)}</div>
        {adding && <form className="account-form account-address-form" onSubmit={saveAddress}>
          <h3>{editId ? "Edit delivery address" : "Add a delivery address"}</h3>
          <div className="account-form-grid">
            <label>Address label<input required maxLength={80} value={addr.label} onChange={(event) => setAddr((value) => ({ ...value, label: event.target.value }))} placeholder="Home, University…" /></label>
            <label>Recipient name<input required maxLength={120} value={addr.recipient_name} onChange={(event) => setAddr((value) => ({ ...value, recipient_name: event.target.value }))} /></label>
            <label>Phone<input required maxLength={30} value={addr.phone} onChange={(event) => setAddr((value) => ({ ...value, phone: event.target.value }))} /></label>
            <label>Address line 1<input required maxLength={300} value={addr.address_line_1} onChange={(event) => setAddr((value) => ({ ...value, address_line_1: event.target.value }))} /></label>
            <label>Address line 2<input maxLength={300} value={addr.address_line_2} onChange={(event) => setAddr((value) => ({ ...value, address_line_2: event.target.value }))} /></label>
            <label>Area / neighbourhood<input maxLength={120} value={addr.area} onChange={(event) => setAddr((value) => ({ ...value, area: event.target.value }))} /></label>
            <label>City<input required maxLength={120} value={addr.city} onChange={(event) => setAddr((value) => ({ ...value, city: event.target.value }))} /></label>
            <label>Postal code<input maxLength={20} value={addr.postal_code} onChange={(event) => setAddr((value) => ({ ...value, postal_code: event.target.value }))} /></label>
            <label>Delivery zone<select value={addr.delivery_zone_id} onChange={(event) => setAddr((value) => ({ ...value, delivery_zone_id: event.target.value }))}><option value="">Choose if applicable</option>{zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}</select></label>
          </div>
          <div className="account-actions"><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save address"}</button><button type="button" className="button button-secondary" onClick={() => setAdding(false)}>Cancel</button></div>
        </form>}
      </section>
      <div className="account-bottom-grid">
        <section className="account-panel" id="account-current-orders"><div className="account-panel-heading"><div><span className="account-overline">TRACK YOUR PURCHASES</span><h2>Current orders</h2></div><span className="account-count">{currentOrders.length}</span></div>
          {currentOrders.length === 0 ? <p className="account-empty-state">You have no active orders right now.</p> : currentOrders.map((order) => <article className="account-order-card" key={order.id}><div><strong>Order {order.order_number}</strong><span>{new Date(order.created_at).toLocaleDateString()}</span></div><strong>৳{Number(order.total_bdt).toLocaleString()}</strong><p>{order.order_status.replaceAll("_", " ")} · {order.fulfilment_status.replaceAll("_", " ")} · {order.payment_status.replaceAll("_", " ")}</p><a href={"/shop/orders/" + order.id}>Track order ↗</a></article>)}
        </section>
        <section className="account-panel"><div className="account-panel-heading"><div><span className="account-overline">PAST PURCHASES</span><h2>Order history</h2></div><span className="account-count">{orders.length}</span></div>
          {orders.length === 0 ? <p className="account-empty-state">Your signed-in orders will appear here.</p> : orders.filter((order) => !currentOrders.some((current) => current.id === order.id)).map((order) => <article className="account-order-card" key={order.id}><div><strong>Order {order.order_number}</strong><span>{new Date(order.created_at).toLocaleDateString()}</span></div><strong>৳{Number(order.total_bdt).toLocaleString()}</strong><p>{order.fulfilment_status.replaceAll("_", " ")}</p><a href={"/shop/orders/" + order.id}>View order ↗</a>{order.fulfilment_status === "delivered" ? <a className="account-order-review-link" href={"/shop/orders/" + order.id + "/review"}>Write a review ↗</a> : null}</article>)}
        </section>
        <section className="account-panel"><div className="account-panel-heading"><div><span className="account-overline">YOUR FEEDBACK</span><h2>My reviews</h2></div><span className="account-count">{reviews.length}</span></div>
          {reviews.length === 0 ? <p className="account-empty-state">Reviews you submit will appear here.</p> : reviews.map((review) => <article className="account-review-card" key={review.id}><p className="account-stars">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p><p>{review.review_text || "Rating only"}</p><span className="account-review-status">{review.status}</span></article>)}
        </section>
      </div>
      {loading && <p className="account-loading" role="status">Refreshing your account details…</p>}
    </div>
  );
}
