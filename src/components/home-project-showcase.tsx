"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProjectArtwork, type ProjectKind } from "@/components/project-artwork";

const projects: Array<{ kind: ProjectKind; title: string; label: string; detail: string; href: string }> = [
  { kind: "bee", title: "Bee Biped Robot", label: "COMPLETED BUILD", detail: "A Bluetooth-controlled, 3D-printed walking robot built around an Arduino Nano, six servos and an LED-matrix face.", href: "/projects/bee-biped" },
  { kind: "lfr", title: "Line Following Robot", label: "THREE KIT TIERS", detail: "Start with an entry build, move up to a competitive sensor array, or choose the encoder-based elite kit.", href: "/projects/line-follower" },
  { kind: "soccerbot", title: "Soccer Bot", label: "THREE KIT TIERS", detail: "Three complete packages for a student soccer robot, from the Budget Scrapper to the Optimized Juggernaut.", href: "/projects/soccer-bot" },
  { kind: "rc", title: "RC Speed Battle", label: "THREE KIT TIERS", detail: "Build the race bot and matching remote together, with a choice of three power and control tiers.", href: "/projects/rc-speed-battle" },
  { kind: "drone", title: "Drone Projects", label: "CUSTOM ENQUIRY", detail: "Have a drone idea? Tell me what you want to build and I can help scope a suitable parts list.", href: "/projects/drone" },
];

export function HomeProjectShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setActiveIndex((current) => (current + 1) % projects.length);
    }, 4_000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section className="home-project-showcase" aria-label="Featured projects">
      <div className="project-showcase-topline">
        <span>PROJECTS / LIVE BUILDS</span>
      </div>
      <div
        className="project-showcase-viewport"
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured projects"
      >
        <div
          className="project-showcase-track"
          style={{ transform: `translateX(-${activeIndex * 20}%)` }}
        >
          {projects.map((project) => (
            <Link
              className="project-showcase-slide"
              href={project.href}
              key={project.kind}
              aria-label={`Open ${project.title} project details`}
            >
              <ProjectArtwork kind={project.kind} showSourceLink={false} />
              <div className="project-showcase-copy">
                <span className="project-showcase-label">{project.label}</span>
                <h2>{project.title}</h2>
                <p>{project.detail}</p>
                <span className="underlined-link">Explore this project →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <div className="home-explore-row">
        <Link className="home-explore-link" href="/projects">Explore more projects <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
