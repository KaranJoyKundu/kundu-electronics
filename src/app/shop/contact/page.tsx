import type { Metadata } from "next";
import { business } from "@/config/business";

export const metadata: Metadata = { title: "Contact" };

function ContactMark({ type }: { type: "phone" | "whatsapp" | "facebook" | "email" }) {
  return (
    <span className="contact-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {type === "phone" ? <><path d="M7 3h3l2 5-2 2a14 14 0 0 0 4 4l2-2 5 2v3c0 1-1 2-2 2C10 19 5 14 5 6c0-2 1-3 2-3Z" /></> :
         type === "whatsapp" ? <><path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z" /><path d="M9 8.5c.5 2 2 3.5 4.5 4.5" /></> :
         type === "facebook" ? <><path d="M14 21v-8h3l.5-3H14V8c0-1 .5-1.5 1.5-1.5H18V4h-3c-3 0-4 1.5-4 4v2H9v3h2v8" /></> :
         <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>}
      </svg>
    </span>
  );
}

export default function ContactPage() {
  return (
    <section className="container simple-page">
      <span className="section-kicker">CONTACT</span>
      <h1>Get in touch</h1>
      <p className="simple-lead">Have a component question or need help with a project? Contact Kundu Electronics in Khulna.</p>
      <div className="support-cards">
        <a href={`tel:${business.contact.publicPhone}`}>
          <ContactMark type="phone" /><strong>Call here</strong>
          <span>{business.contact.publicPhoneDisplay}</span>
        </a>
        <a href={business.contact.whatsappUrl} target="_blank" rel="noreferrer">
          <ContactMark type="whatsapp" /><strong>WhatsApp</strong>
          <span>Message Kundu Electronics</span>
        </a>
        <a href={business.contact.facebookUrl} target="_blank" rel="noreferrer">
          <ContactMark type="facebook" /><strong>Facebook</strong>
          <span>Kundu Electronics</span>
        </a>
        <a href={`mailto:${business.contact.publicEmail}`}>
          <ContactMark type="email" /><strong>Email</strong>
          <span>{business.contact.publicEmail}</span>
        </a>
      </div>
      <div className="notice-panel">
        <strong>Business location</strong>
        <p>{business.contact.publicAddress}</p>
        <p>{business.consultationLabel}. Opening hours: {business.contact.openingHours ?? "Contact the shop to confirm"}.</p>
      </div>
    </section>
  );
}
