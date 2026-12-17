import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { parseHmacSecret } from "@/lib/checkout/security";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { setCheckoutEnabled, updateDeliveryZone, updatePaymentSettings } from "../actions";
import { TelegramTestButton } from "@/components/admin/telegram-test-button";
import { PendingSubmitButton } from "@/components/forms/pending-submit-button";

export const metadata: Metadata = { title: "Store settings · Admin" };

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, principal, supabase] = await Promise.all([searchParams, getStorePrincipal(), createServerSupabaseClient()]);
  if (!principal) redirect("/shop/admin/login");
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");
  if (!supabase) return <section className="simple-page"><h1>Store settings</h1><p>Connect Supabase to configure the store.</p></section>;

  const [settingsResult, methodsResult, zonesResult] = await Promise.all([
    supabase.from("store_settings").select("checkout_enabled,reservation_ttl_minutes").eq("singleton", true).maybeSingle(),
    supabase.from("payment_method_settings").select("method,is_enabled,receiving_number,customer_instructions,updated_at").order("method"),
    supabase.from("delivery_zones").select("id,code,name,coverage_description,delivery_charge_bdt,is_enabled").order("name"),
  ]);

  const errors = [settingsResult.error, methodsResult.error, zonesResult.error].filter(Boolean);
  if (errors.length) {
    return <section className="admin-page">
      <div className="admin-page-heading"><div><span className="section-kicker">OWNER CONFIGURATION</span><h1>Store settings</h1><p>Store settings could not be read from the database.</p></div></div>
      <div className="notice-panel"><strong>Settings access needs attention</strong><p>The database returned an access or schema error. Confirm the latest admin-settings migration is applied and reload this page.</p></div>
    </section>;
  }

  const settings = settingsResult.data;
  const methods = methodsResult.data ?? [];
  const zones = zonesResult.data ?? [];
  const enabledMethods = methods.filter((method) => method.is_enabled && method.receiving_number && method.customer_instructions).length;
  const enabledZones = zones.filter((zone) => zone.is_enabled && zone.delivery_charge_bdt !== null).length;
  const checkoutReady = Boolean(parseHmacSecret(process.env.APP_HMAC_SECRET) && createAdminSupabaseClient());
  const messages: Record<string, string> = {
    saved: "Settings saved.",
    "checkout-prerequisites": "Enable at least one fully configured payment method and one delivery zone with a known charge before checkout can be enabled.",
    "checkout-server-not-ready": "Checkout activation is blocked until the server-only Supabase key and APP_HMAC_SECRET are configured in the hosting environment.",
    "save-failed": "The update was not saved. Your previous settings remain unchanged. Check permissions and field values.",
    invalid: "The submitted values are incomplete or invalid. Review the form and try again.",
  };

  return <section className="admin-page">
    <div className="admin-page-heading">
      <div><span className="section-kicker">OWNER CONFIGURATION</span><h1>Store settings</h1><p>Manage customer checkout, payment instructions, delivery charges and order notifications.</p></div>
      <span className={`admin-status-pill ${settings?.checkout_enabled ? "admin-status-confirmed" : "admin-status-cancelled"}`}>{settings?.checkout_enabled ? "Checkout enabled" : "Checkout disabled"}</span>
    </div>
    {result ? <p role="status" className={result === "saved" ? "admin-result-success" : "admin-result-error"}>{messages[result] ?? "The settings action could not be completed."}</p> : null}

    <div className="admin-settings-summary">
      <article><span>Checkout</span><strong>{settings?.checkout_enabled ? "Enabled" : "Disabled"}</strong><small>{checkoutReady ? "Server configuration present" : "Server configuration incomplete"}</small></article>
      <article><span>Payment methods</span><strong>{enabledMethods} / {methods.length}</strong><small>Enabled and configured</small></article>
      <article><span>Delivery zones</span><strong>{enabledZones} / {zones.length}</strong><small>Enabled with confirmed charges</small></article>
    </div>

    <section className="admin-section">
      <div className="admin-section-heading"><div><h2>Checkout availability</h2><p>Keep this switch off if payment or delivery details are incomplete.</p></div></div>
      <article className="admin-editor admin-checkout-setting">
        <div><strong>Customer checkout</strong><p>{settings?.checkout_enabled ? "Customers can submit orders using the payment and delivery options below." : "Customers can browse the catalogue, but checkout is currently disabled."}</p></div>
        <form action={setCheckoutEnabled} className="admin-checkout-toggle">
          <label className="admin-check"><input name="enabled" type="checkbox" defaultChecked={settings?.checkout_enabled ?? false} disabled={!checkoutReady && !(settings?.checkout_enabled ?? false)} /> Enable customer checkout</label>
          <PendingSubmitButton className="button button-small" pendingLabel="Saving checkout…">Save checkout setting</PendingSubmitButton>
        </form>
        {!checkoutReady ? <p className="admin-footnote">Checkout activation is blocked until both server-only environment keys are present. Never paste secrets into this page or the repository.</p> : null}
        <p className="admin-footnote">Reservation expiry: {settings?.reservation_ttl_minutes ? `${settings.reservation_ttl_minutes} minutes` : "Not configured. Reservations are not released on an arbitrary timer."}</p>
      </article>
    </section>

    <section className="admin-section">
      <div className="admin-section-heading"><div><h2>Manual payment methods</h2><p>Only show a method when its receiving number and instructions are correct.</p></div></div>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Method</th><th>Status</th><th>Receiving number</th><th>Customer instructions</th><th>Last updated</th><th>Edit</th></tr></thead>
        <tbody>{methods.length === 0 ? <tr><td colSpan={6}>No payment methods are configured.</td></tr> : methods.map((method) => <tr key={method.method}>
          <td><strong>{method.method.toUpperCase()}</strong></td>
          <td><span className={`admin-status-pill ${method.is_enabled ? "admin-status-confirmed" : "admin-status-cancelled"}`}>{method.is_enabled ? "Enabled" : "Disabled"}</span></td>
          <td>{method.receiving_number || "Not configured"}</td>
          <td><span className="admin-table-description">{method.customer_instructions || "No instructions saved"}</span></td>
          <td>{new Date(method.updated_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</td>
          <td><details className="admin-row-details"><summary>Edit method</summary><form action={updatePaymentSettings} className="admin-action-form">
            <input type="hidden" name="method" value={method.method} />
            <label>Receiving number<input name="receivingNumber" defaultValue={method.receiving_number ?? ""} maxLength={32} placeholder="Owner-configured number" /></label>
            <label>Customer instructions<textarea name="instructions" defaultValue={method.customer_instructions ?? ""} rows={4} maxLength={500} placeholder="Exact owner-approved Send Money instructions" /></label>
            <label className="admin-check"><input name="enabled" type="checkbox" defaultChecked={method.is_enabled} /> Enable this payment method</label>
            <PendingSubmitButton className="button button-small" pendingLabel="Saving payment method…">Save {method.method}</PendingSubmitButton>
          </form></details></td>
        </tr>)}</tbody>
      </table></div>
    </section>

    <section className="admin-section">
      <div className="admin-section-heading"><div><h2>Delivery zones</h2><p>KUET pickup is free at Pocket Gate. KUET home delivery is ৳50 for addresses inside KUET; the shop confirms address and availability.</p></div></div>
      <details className="admin-editor admin-add-zone"><summary>+ Add delivery zone</summary><form action={updateDeliveryZone} className="admin-form-grid">
        <label>Zone code<input name="code" required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="khulna-city" /></label>
        <label>Zone name<input name="name" required maxLength={120} placeholder="Khulna city" /></label>
        <label>Delivery charge (BDT)<input name="chargeBdt" type="number" min="0" max="1000000" step="1" required /></label>
        <label>Coverage description<input name="coverage" maxLength={500} placeholder="Areas served and delivery estimate" /></label>
        <label className="admin-check"><input name="enabled" type="checkbox" /> Enable this zone</label>
        <div className="admin-full-field"><PendingSubmitButton className="button button-small" pendingLabel="Creating zone…">Create delivery zone</PendingSubmitButton></div>
      </form></details>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Zone</th><th>Coverage</th><th className="admin-number-cell">Charge</th><th>Status</th><th>Code</th><th>Edit</th></tr></thead>
        <tbody>{zones.length === 0 ? <tr><td colSpan={6}>No delivery zones are configured.</td></tr> : zones.map((zone) => <tr key={zone.id}>
          <td><strong>{zone.name}</strong></td>
          <td><span className="admin-table-description">{zone.coverage_description || "No coverage description saved"}</span></td>
          <td className="admin-number-cell">{zone.delivery_charge_bdt === null ? "Not set" : formatPrice(zone.delivery_charge_bdt)}</td>
          <td><span className={`admin-status-pill ${zone.is_enabled ? "admin-status-confirmed" : "admin-status-cancelled"}`}>{zone.is_enabled ? "Enabled" : "Disabled"}</span></td>
          <td><code>{zone.code}</code></td>
          <td><details className="admin-row-details"><summary>Edit zone</summary><form action={updateDeliveryZone} className="admin-action-form">
            <input type="hidden" name="id" value={zone.id} />
            <label>Code<input name="code" defaultValue={zone.code} required pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
            <label>Name<input name="name" defaultValue={zone.name} required maxLength={120} /></label>
            <label>Charge (BDT)<input name="chargeBdt" type="number" min="0" max="1000000" step="1" defaultValue={zone.delivery_charge_bdt ?? ""} /></label>
            <label>Coverage<input name="coverage" defaultValue={zone.coverage_description ?? ""} maxLength={500} /></label>
            <label className="admin-check"><input name="enabled" type="checkbox" defaultChecked={zone.is_enabled} /> Enabled</label>
            <PendingSubmitButton className="button button-small" pendingLabel="Saving zone…">Save zone</PendingSubmitButton>
          </form></details></td>
        </tr>)}</tbody>
      </table></div>
    </section>

    <section className="admin-section">
      <div className="admin-section-heading"><div><h2>Telegram order notifications</h2><p>Register Telegram message updates for owner commands and order-button callbacks, then verify that notifications reach your private chat.</p></div></div>
      <article className="admin-editor admin-telegram-settings"><div><strong>Order controls in Telegram</strong><p>Bot token, chat ID and webhook secret stay on the server and are never shown in this console.</p></div><TelegramTestButton /></article>
    </section>
  </section>;
}

function formatPrice(value: number) {
  return `৳${Number(value).toLocaleString("en-BD")}`;
}
