import type { Metadata } from "next";
import { business } from "@/config/business";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <section className="container simple-page">
      <span className="section-kicker">CONTACT</span>
      <h1>Get in touch</h1>
      <p className="simple-lead">Have a component question or need help with a project? Contact Kundu Electronics in Khulna.</p>
      <div className="support-cards">
        <a href={`tel:${business.contact.publicPhone}`}>
          <span aria-hidden="true">☎</span><strong>Call here</strong>
          <span>{business.contact.publicPhoneDisplay}</span>
        </a>
        <a href={business.contact.whatsappUrl} target="_blank" rel="noreferrer">
          <span aria-hidden="true">◉</span><strong>WhatsApp</strong>
          <span>Message Kundu Electronics</span>
        </a>
        <a href={business.contact.facebookUrl} target="_blank" rel="noreferrer">
          <span aria-hidden="true">f</span><strong>Facebook</strong>
          <span>Kundu Electronics</span>
        </a>
        <a href={`mailto:${business.contact.publicEmail}`}>
          <span aria-hidden="true">✉</span><strong>Email</strong>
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
