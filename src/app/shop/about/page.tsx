import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { business } from "@/config/business";

export const metadata: Metadata = {
  title: "About the Founder",
  description: "Meet Karan Joy Kundu and learn why he started Kundu Electronics for KUET students.",
};

export default function AboutPage() {
  return (
    <section className="container simple-page founder-page">
      <div className="breadcrumb"><Link href="/shop">Home</Link><span>/</span><span>About the Founder</span></div>
      <div className="founder-hero">
        <div className="founder-photo-wrap"><Image src="/images/brand/founder.jpg" alt="Karan Joy Kundu, founder of Kundu Electronics" width={200} height={200} priority /></div>
        <div>
          <span className="section-kicker">THE PERSON BEHIND THE PARTS</span>
          <h1>Meet <em>Karan Joy Kundu.</em></h1>
          <p className="simple-lead">ECE &apos;24 · Khulna University of Engineering & Technology</p>
          <p>Kundu Electronics began with a problem many KUET students know: finding the right electronics components when a lab, experiment or project needs them.</p>
        </div>
      </div>
      <div className="founder-story-grid">
        <article className="founder-story-main">
          <span className="section-kicker">WHY I STARTED</span>
          <h2>A small missing component shouldn&apos;t stop a whole project.</h2>
          <p>When Karan first came to KUET, he looked for logic gate ICs, sensors, small modules and the basic components needed for lab work and hobby projects.</p>
          <p>Surprisingly, finding those parts around campus was difficult. Sometimes the only options were to travel all the way to Dhaka or order online and wait several days. A tiny missing component could delay an entire lab or project.</p>
          <p>After facing that problem more than once, the idea was simple: <strong>if students need these parts nearby, we should make them easier to find locally.</strong> That became Kundu Electronics.</p>
        </article>
        <aside className="founder-promise">
          <span className="section-kicker">THE IDEA</span>
          <h2>Make common parts easier to get.</h2>
          <p>Keep useful components close to campus, reduce waiting and shipping hassle, and make project work a little less stressful.</p>
          <span className="founder-promise-mark">01 / KUET</span>
        </aside>
      </div>
      <section className="founder-content-section">
        <span className="section-kicker">WHAT YOU CAN FIND</span>
        <h2>Useful components for learning and building.</h2>
        <div className="founder-offer-grid">
          <article><span>01</span><h3>Lab essentials</h3><p>Logic gate ICs, common electronic components and the small parts needed for practical lab work.</p></article>
          <article><span>02</span><h3>Microcontrollers & robotics</h3><p>Arduino and microcontroller parts, sensors, modules, connectors and small tools.</p></article>
          <article><span>03</span><h3>Special requests</h3><p>When a part is not on the shelf, Ask us about sourcing a part that is not currently listed.</p></article>
        </div>
      </section>
      <section className="founder-content-section founder-support-section">
        <span className="section-kicker">MORE THAN A COMPONENT SHOP</span>
        <h2>Need help choosing parts or finishing a circuit?</h2>
        <p>We aim to keep prices student-friendly and offer components suitable for practical projects and experiments.</p>
        <p>You can message us even if you are not buying anything. Drawing on Karan’s ECE experience, we are happy to help you choose components, discuss a circuit, or plan what to add or avoid. And when someone has a temporary money issue but urgently needs a part for a lab or project, I will try to work something out with them.</p>
        <p><strong>Customer service comes first.</strong> I believe a good experience and honest help speak louder than an advertisement.</p>
        <div className="founder-cta-row">
          <Link className="button button-primary" href="/shop/contact">Contact Kundu Electronics</Link>
          <a className="button button-outline" href={business.contact.whatsappUrl + "?text=" + encodeURIComponent("Hello Kundu Electronics, we need help with an electronics project.")} target="_blank" rel="noreferrer">Message us on WhatsApp ↗</a>
        </div>
      </section>
    </section>
  );
}
