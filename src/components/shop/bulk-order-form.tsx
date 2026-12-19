"use client";

import { useState, type FormEvent } from "react";
import { business } from "@/config/business";
import { useToast } from "@/components/ui/toast";

/** No backend needed: the inquiry opens WhatsApp (or email) with the details filled in. */
export function BulkOrderForm() {
  const { toast } = useToast();
  const [channel, setChannel] = useState<"whatsapp" | "email">("whatsapp");
  const [wantsAlerts, setWantsAlerts] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const lines = [
      "Bulk order inquiry (Kundu Electronics website)",
      `Name: ${field("name")}`, `Phone: ${field("phone")}`,
      field("org") ? `Organisation: ${field("org")}` : "",
      `Parts and quantities:\n${field("items")}`,
      field("needBy") ? `Needed by: ${field("needBy")}` : "",
      wantsAlerts ? "Please also add me to offer and restock alerts." : "",
    ].filter(Boolean);
    const text = lines.join("\n");
    toast("Opening your message. Please press send to finish.", { tone: "info" });
    if (channel === "whatsapp") window.open(`${business.contact.whatsappUrl}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    else window.location.href = `mailto:${business.contact.publicEmail}?subject=${encodeURIComponent("Bulk order inquiry")}&body=${encodeURIComponent(text)}`;
  }

  return (
    <form className="form-card-grid kc-card" onSubmit={submit}>
      <div className="form-row">
        <label className="form-field">Your name<input className="field" name="name" required maxLength={80} autoComplete="name" /></label>
        <label className="form-field">Phone<input className="field" name="phone" required maxLength={20} inputMode="tel" autoComplete="tel" pattern="[0-9+\s-]{6,20}" /></label>
      </div>
      <label className="form-field">School, club or company (optional)<input className="field" name="org" maxLength={100} /></label>
      <label className="form-field">Parts and quantities<textarea className="field" name="items" required rows={6} maxLength={1500} placeholder={"Example:\nArduino Nano x 20\nSG90 servo x 60"} /></label>
      <label className="form-field">Needed by (optional)<input className="field" name="needBy" type="date" /></label>
      <fieldset className="form-field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ padding: 0, marginBottom: 6 }}>Send my inquiry by</legend>
        <div className="product-actions-row" style={{ marginTop: 0 }}>
          {(["whatsapp", "email"] as const).map((value) => (
            <button type="button" key={value} className="icon-text-btn" aria-pressed={channel === value} onClick={() => setChannel(value)}>{value === "whatsapp" ? "WhatsApp" : "Email"}</button>
          ))}
        </div>
      </fieldset>
      <label className="kc-check"><input type="checkbox" checked={wantsAlerts} onChange={(event) => setWantsAlerts(event.target.checked)} /><span className="kc-check-box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.500 6.500 12 13 4.500" /></svg></span>Notify me about offers and restocks</label>
      <button className="button button-primary" type="submit">Send inquiry</button>
    </form>
  );
}
