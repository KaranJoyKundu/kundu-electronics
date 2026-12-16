"use client";

import { useState, type FormEvent } from "react";

type FeedbackCategory = "website" | "products" | "orders" | "delivery" | "other";

export function FeedbackForm({ defaultName = "", defaultEmail = "" }: { defaultName?: string; defaultEmail?: string }) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [category, setCategory] = useState<FeedbackCategory>("website");
  const [orderNumber, setOrderNumber] = useState("");
  const [message, setMessage] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/shop/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ displayName: name.trim(), email: email.trim(), category, orderNumber: orderNumber.trim(), message: message.trim(), companyWebsite }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error || "Your feedback could not be sent. Please try again.");
        return;
      }
      setSuccess(result.message || "Thank you. Your feedback has been sent to our team.");
      setMessage("");
      setOrderNumber("");
      setCategory("website");
      setCompanyWebsite("");
    } catch {
      setError("A network error occurred. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="feedback-form" onSubmit={submit}>
      <div className="feedback-form-intro">
        <span className="section-kicker">YOUR VOICE MATTERS</span>
        <h2>Tell us what could be better.</h2>
        <p>Every message is reviewed by the Kundu Electronics team. Please do not include passwords, payment PINs or other sensitive information.</p>
      </div>
      {success ? <div className="feedback-success" role="status"><strong>Feedback received</strong><p>{success}</p></div> : null}
      {error ? <p className="feedback-error" role="alert">{error}</p> : null}
      <div className="feedback-fields">
        <label>Your name <span>Optional</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoComplete="name" placeholder="How should we address you?" /></label>
        <label>Email address <span>Optional</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="email" placeholder="For a reply, if needed" /></label>
        <label>What is this about?<select value={category} onChange={(event) => setCategory(event.target.value as FeedbackCategory)}><option value="website">Website experience</option><option value="products">Products and catalogue</option><option value="orders">An order or payment</option><option value="delivery">Delivery</option><option value="other">Something else</option></select></label>
        <label>Order number <span>Optional</span><input value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} maxLength={48} placeholder="Only if your message concerns an order" /></label>
        <label className="feedback-message-field">Your feedback<textarea value={message} onChange={(event) => setMessage(event.target.value)} minLength={12} maxLength={3000} rows={7} required placeholder="Tell us what happened, what worked well, or what you would like us to improve…" /><small>{message.length}/3000 characters</small></label>
        <label className="feedback-honeypot" aria-hidden="true">Leave this field empty<input tabIndex={-1} autoComplete="off" value={companyWebsite} onChange={(event) => setCompanyWebsite(event.target.value)} /></label>
      </div>
      <div className="feedback-submit-row"><p>Feedback goes directly to our private admin inbox.</p><button className="button button-primary" type="submit" disabled={busy || message.trim().length < 12}>{busy ? "Sending feedback…" : "Send feedback"}</button></div>
    </form>
  );
}
