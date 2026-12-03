import Link from "next/link";
import { ProjectArtwork, type ProjectKind } from "@/components/project-artwork";

const projects: Array<{ kind: ProjectKind; title: string; label: string; detail: string; href: string }> = [
  { kind: "bee", title: "Bee Biped Robot", label: "COMPLETED BUILD", detail: "A Bluetooth-controlled, 3D-printed walking robot built around an Arduino Nano, six servos and an LED-matrix face.", href: "/projects/bee-biped" },
  { kind: "lfr", title: "Line Following Robot", label: "THREE KIT TIERS", detail: "Start with an entry build, move up to a competitive sensor array, or choose the encoder-based elite kit.", href: "/projects/line-follower" },
  { kind: "soccerbot", title: "Soccer Bot", label: "THREE KIT TIERS", detail: "Three complete packages for a student soccer robot, from the Budget Scrapper to the Optimized Juggernaut.", href: "/projects/soccer-bot" },
  { kind: "rc", title: "RC Speed Battle", label: "THREE KIT TIERS", detail: "Build the race bot and matching remote together, with a choice of three power and control tiers.", href: "/projects/rc-speed-battle" },
  { kind: "drone", title: "Drone Projects", label: "CUSTOM ENQUIRY", detail: "Have a drone idea? Tell me what you want to build and I can help scope a suitable parts list.", href: "/projects/drone" },
];

export function HomeProjectShowcase() {
  return (
    <section className="home-project-showcase" aria-label="Featured projects">
      <div className="project-showcase-topline">
        <span>PROJECTS / LIVE BUILDS</span>
        <span>SCROLL OR SWIPE TO EXPLORE</span>
      </div>
      <div className="project-showcase-viewport" role="region" aria-label="Scrollable featured projects" tabIndex={0}>
        <div className="project-showcase-track">
          {projects.map((project) => (
            <article className="project-showcase-slide" key={project.kind}>
              <Link className="project-showcase-art-link" href={project.href} aria-label={`Open ${project.title} project details`}>
                <ProjectArtwork kind={project.kind} />
              </Link>
              <div className="project-showcase-copy">
                <span className="project-showcase-label">{project.label}</span>
                <h2><Link href={project.href}>{project.title}</Link></h2>
                <p>{project.detail}</p>
                <Link className="underlined-link" href={project.href}>Explore this project →</Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
