import Image from "next/image";
import Link from "next/link";
import { ScrollReveal } from "@/components/scroll-reveal";

const projects = [
  { no: "01", name: "Daredevil's Eye", type: "Assistive technology · Computer vision", desc: "A camera-based assistant exploring accessible scene understanding and Bangla spoken guidance.", href: "/projects" },
  { no: "02", name: "Bee Biped Robot", type: "Robotics · Embedded systems", desc: "A 3D-printed biped robot built through 50+ iterations, with six servo joints and Bluetooth control.", href: "https://karanjoykundu.github.io/portfolio/projects/bee-biped-robot" },
  { no: "03", name: "Arduino Radar Station V2", type: "Sensors · Interfaces", desc: "A live radar-style interface driven by ultrasonic sensing, servo movement and serial diagnostics.", href: "/lab" }
];

export default function Home() {
  return <>
    <section className="hero editorial-hero section-wrap">
      <div className="hero-copy">
        <div className="eyebrow"><span className="pulse" /> KUET · ECE · KHULNA, BANGLADESH</div>
        <p className="hero-kicker">ENGINEERING / ROBOTICS / SOFTWARE</p>
        <h1>Curious by nature.<br /><em>Builder by choice.</em></h1>
        <p className="hero-intro">I'm Karan Joy Kundu. I build things at the intersection of electronics, embedded systems and software — from robots and assistive technology to tools that solve everyday problems.</p>
        <div className="hero-actions"><Link className="button button-primary" href="/projects">Explore my work <span>↗</span></Link><Link className="text-link" href="/about">Get to know me <span>↗</span></Link></div>
        <div className="hero-meta"><span>01 — IDEAS TO PROTOTYPES</span><span>02 — TEST, LEARN, REPEAT</span></div>
      </div>
      <div className="hero-photo-wrap">
        <div className="hero-photo"><Image src="https://karanjoykundu.github.io/portfolio/images/bee/photo1.jpg" alt="Bee, the 3D-printed biped robot built by Karan" fill priority unoptimized sizes="(max-width: 800px) 90vw, 42vw" /></div>
        <div className="photo-caption"><span>FIELD NOTE / 001</span><span>BEE BIPED ROBOT · 2026</span></div>
        <span className="photo-side-note">BUILT, TESTED & DOCUMENTED</span>
      </div>
      <div className="hero-index">KJK / 26<br /><span>PERSONAL ENGINEERING LOG</span></div>
    </section>
    <div className="ticker" aria-label="Areas of work"><div className="ticker-track"><span>EMBEDDED SYSTEMS</span><b>✳</b><span>ROBOTICS</span><b>✳</b><span>HARDWARE</span><b>✳</b><span>COMPUTER VISION</span><b>✳</b><span>PROTOTYPING</span><b>✳</b><span>EMBEDDED SYSTEMS</span></div></div>
    <ScrollReveal><section className="section-wrap section-block">
      <div className="section-heading"><div><span className="eyebrow">01 / SELECTED WORK</span><h2>Things I've brought to life.</h2></div><Link className="text-link" href="/projects">View all projects <span>↗</span></Link></div>
      <div className="project-grid">{projects.map((p, i) => <article className="project-card editorial-card" key={p.no}><Link href={p.href} className="project-card-link">
        <div className="project-art editorial-art"><span className="art-index">{p.no} / PROJECT</span>{i === 1 ? <Image src="https://karanjoykundu.github.io/portfolio/images/bee/20260819_141629.jpg" alt="Internal electronics and wiring of Bee biped robot" fill unoptimized sizes="(max-width: 800px) 90vw, 30vw" /> : <div className="type-art"><span>{i === 0 ? "D·E" : "RADAR"}</span><small>{i === 0 ? "VISION / ACCESSIBILITY" : "SENSING / CONTROL"}</small></div>}<span className="art-tag">0{i + 1} — OPEN PROJECT ↗</span></div>
        <div className="project-info"><div><span className="project-type">{p.type}</span><h3>{p.name}</h3><p>{p.desc}</p></div><span className="card-arrow">↗</span></div>
      </Link></article>)}</div>
    </section></ScrollReveal>
    <ScrollReveal><section className="timeline-section"><div className="section-wrap timeline-inner"><div className="timeline-intro"><span className="eyebrow">02 / THE JOURNEY SO FAR</span><h2>Learning by<br /><em>doing the work.</em></h2><p>Every build leaves behind more than a finished object. It leaves a better question, a new skill, or a reason to try again.</p></div>
      <div className="timeline-list"><article><span>01 / FOUNDATION</span><h3>Electronics & engineering</h3><p>Studying Electronics and Communication Engineering at KUET while exploring circuits, programming and practical systems.</p></article><article><span>02 / MAKING</span><h3>From components to prototypes</h3><p>Building robots, embedded projects and practical tools — learning through repeated testing and iteration.</p></article><article><span>03 / INDEPENDENCE</span><h3>Kundu Electronics</h3><p>Running a student-focused electronics components business to make practical parts easier to access for makers and students.</p></article><article><span>04 / WHAT'S NEXT</span><h3>Accessible technology & intelligent systems</h3><p>Exploring assistive vision, local AI workflows and the bridge between physical hardware and useful software.</p></article></div>
    </div></section></ScrollReveal>
    <ScrollReveal><section className="section-wrap section-block proof-section"><div className="section-heading"><div><span className="eyebrow">03 / PROOF OF WORK</span><h2>Milestones, with receipts.</h2></div><Link className="text-link" href="/achievements">Achievements & credentials <span>↗</span></Link></div>
      <div className="proof-card"><div className="proof-number">01</div><div><span className="eyebrow">PROJECT MILESTONE · 2026</span><h3>Bee Biped Robot — built for hands-on learning</h3><p>Built a 3D-printed biped robot over six weeks and 50+ iterations, then delivered it as a teaching aid for Khulna City College. The public LinkedIn project post documents the build, engineering trade-offs and source code.</p><a href="https://www.linkedin.com/in/karan-joy-kundu-b460513b3/" target="_blank" rel="noreferrer" className="text-link">See the LinkedIn record ↗</a></div><div className="proof-stamp">VERIFIABLE<br />PROJECT</div></div>
    </section></ScrollReveal>
    <section className="shop-band"><div className="section-wrap shop-band-inner"><div><span className="eyebrow">THE PRACTICAL SIDE</span><h2>Building is easier<br />when parts are <em>within reach.</em></h2><p>Kundu Electronics brings useful electronic components and practical solutions closer to students, makers and builders.</p><Link href="/shop" className="button button-light">Visit Kundu Electronics <span>↗</span></Link></div><div className="shop-band-mark">K<span>.</span>E</div></div></section>
    <ScrollReveal><section className="section-wrap section-block final-cta"><span className="eyebrow">HAVE AN IDEA OR A PROBLEM?</span><h2>Let's build something<br /><em>that matters.</em></h2><div className="hero-actions"><Link className="button button-primary" href="/contact">Get in touch <span>↗</span></Link><a className="text-link" href="https://www.linkedin.com/in/karan-joy-kundu-b460513b3/" target="_blank" rel="noreferrer">Connect on LinkedIn ↗</a></div></section></ScrollReveal>
  </>;
}