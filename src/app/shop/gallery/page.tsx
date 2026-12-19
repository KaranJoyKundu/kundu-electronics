import type { Metadata } from "next";
import Link from "next/link";
import { OwnerProductGallery } from "@/components/owner-product-gallery";
import { ProjectArtwork, type ProjectKind } from "@/components/project-artwork";
import { getStorefrontCatalogue } from "@/data/storefront";
import "./gallery.css";
import { SHOP_PRODUCTS_URL } from "@/config/links";

export const metadata: Metadata = {
  title: "Product photo gallery",
  description: "Browse the Kundu Electronics product photo gallery and open matching catalogue listings.",
};

export default async function GalleryPage() {
  const catalogue = await getStorefrontCatalogue(211, 1);
  const products = catalogue.products;
  const projects: Array<{ kind: ProjectKind; title: string; eyebrow: string; description: string; href: string }> = [
    { kind: "bee", title: "Bee Biped Robot", eyebrow: "COMPLETED BUILD", description: "A six-servo walking robot with a custom 3D-printed body and Bluetooth control.", href: "/shop/projects/bee-biped" },
    { kind: "lfr", title: "Line Following Robot", eyebrow: "ROBOTICS KIT", description: "Build an autonomous robot and choose the kit tier for your goals.", href: "/shop/projects/line-follower" },
    { kind: "soccerbot", title: "Soccer Bot", eyebrow: "COMPETITION BUILD", description: "A student soccer robot project with three build packages.", href: "/shop/projects/soccer-bot" },
    { kind: "rc", title: "RC Speed Battle", eyebrow: "ROBOTICS KIT", description: "A remote-controlled speed build with matched controller packages.", href: "/shop/projects/rc-speed-battle" },
    { kind: "drone", title: "Drone Projects", eyebrow: "CUSTOM ENQUIRY", description: "Explore the build and ask us to help plan your next aerial project.", href: "/shop/projects/drone" },
  ];
  return (
    <div className="owner-gallery-page">
      <div className="container">
        <div className="owner-gallery-breadcrumb"><Link href="/shop">Home</Link><span>/</span><span>Photo gallery</span></div>
        <header className="owner-gallery-heading">
          <span className="section-kicker">KUNDU ELECTRONICS / PRODUCT PREVIEWS</span>
          <h1>Built, tested & <em>captured.</em></h1>
          <p>A closer look at the robots, prototypes and components behind Kundu Electronics. Explore real project photographs, then browse the parts catalogue.</p>
          <div className="owner-gallery-notice"><strong>Stock can change</strong><span>Stock indicators come from the shop inventory workbook. Please message us to reconfirm availability before travelling or ordering.</span></div>
        </header>
        <section className="gallery-projects" aria-labelledby="gallery-projects-title">
          <div className="gallery-section-heading"><div><span className="section-kicker">THE PROJECT WORKBENCH</span><h2 id="gallery-projects-title">Real builds. Real <em>progress.</em></h2><p>Project photographs and build stories from the workshop.</p></div><Link className="underlined-link" href="/projects">Explore all projects →</Link></div>
          <div className="gallery-project-grid">{projects.map((project) => <Link className="gallery-project-card" href={project.href} key={project.kind}><div className="gallery-project-photo"><ProjectArtwork kind={project.kind} /></div><div className="gallery-project-copy"><span>{project.eyebrow}</span><h3>{project.title}</h3><p>{project.description}</p><b>View project <i aria-hidden="true">↗</i></b></div></Link>)}</div>
        </section>
        <section className="gallery-products" aria-labelledby="gallery-products-title"><div className="gallery-section-heading"><div><span className="section-kicker">THE COMPONENT LIBRARY</span><h2 id="gallery-products-title">Parts for your <em>next build.</em></h2><p>Browse the product photographs and open any item for details.</p></div><a className="underlined-link" href={SHOP_PRODUCTS_URL}>Shop all components →</a></div><OwnerProductGallery products={products} /></section>
        <div className="owner-gallery-footer">
          <div><span className="section-kicker">CAN&apos;T FIND WHAT YOU NEED?</span><h2>Tell us what you&apos;re building.</h2><p>Ask the shop about a component, a compatible alternative, or help choosing parts.</p></div>
          <Link className="button button-primary" href="https://wa.me/8801570263442?text=Hello%20Kundu%20Electronics%2C%20I%20need%20help%20finding%20electronics%20components." target="_blank" rel="noopener noreferrer">Chat on WhatsApp <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </div>
  );
}
