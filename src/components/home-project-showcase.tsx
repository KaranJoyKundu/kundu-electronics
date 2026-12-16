"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ProjectArtwork, type ProjectKind } from "@/components/project-artwork";

const projects: Array<{ kind: ProjectKind; title: string; label: string; detail: string; href: string }> = [
  { kind: "bee", title: "Bee Biped Robot", label: "COMPLETED BUILD", detail: "A Bluetooth-controlled, 3D-printed walking robot built around an Arduino Nano, six servos and an LED-matrix face.", href: "/shop/projects/bee-biped" },
  { kind: "lfr", title: "Line Following Robot", label: "THREE KIT TIERS", detail: "Start with an entry build, move up to a competitive sensor array, or choose the encoder-based elite kit.", href: "/shop/projects/line-follower" },
  { kind: "soccerbot", title: "Soccer Bot", label: "THREE KIT TIERS", detail: "Three complete packages for a student soccer robot, from the Budget Scrapper to the Optimized Juggernaut.", href: "/shop/projects/soccer-bot" },
  { kind: "rc", title: "RC Speed Battle", label: "THREE KIT TIERS", detail: "Build the race bot and matching remote together, with a choice of three power and control tiers.", href: "/shop/projects/rc-speed-battle" },
  { kind: "drone", title: "Drone Projects", label: "CUSTOM ENQUIRY", detail: "Have a drone idea? Tell us what you want to build and we can help scope a suitable parts list.", href: "/shop/projects/drone" },
];

export function HomeProjectShowcase() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const slides = viewport.querySelectorAll<HTMLElement>(".project-showcase-slide");
      if (!slides.length) return;

      activeIndexRef.current = (activeIndexRef.current + 1) % slides.length;
      const nextSlide = slides[activeIndexRef.current];
      viewport.scrollTo({
        left: activeIndexRef.current === 0 ? 0 : nextSlide.offsetLeft - slides[0].offsetLeft,
        behavior: "smooth",
      });
    }, 4_000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section className="home-project-showcase" aria-label="Featured projects">
      <div className="project-showcase-topline">
        <span>PROJECTS / LIVE BUILDS</span>
      </div>
      <div
        ref={viewportRef}
        className="project-showcase-viewport"
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured projects"
      >
        <div className="project-showcase-track">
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
    </section>
  );
}
