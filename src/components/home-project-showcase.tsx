"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ProjectArtwork, type ProjectKind } from "@/components/project-artwork";

const projects: Array<{ kind: ProjectKind; title: string; label: string; detail: string; href: string }> = [
  { kind: "bee", title: "Bee Biped Robot", label: "COMPLETED BUILD", detail: "A Bluetooth-controlled, 3D-printed walking robot built around an Arduino Nano, six servos and an LED-matrix face.", href: "/projects/bee-biped" },
  { kind: "lfr", title: "Line Following Robot", label: "THREE KIT TIERS", detail: "Start with an entry build, move up to a competitive sensor array, or choose the encoder-based elite kit.", href: "/projects/line-follower" },
  { kind: "soccerbot", title: "Soccer Bot", label: "THREE KIT TIERS", detail: "Three complete packages for a student soccer robot, from the Budget Scrapper to the Optimized Juggernaut.", href: "/projects/soccer-bot" },
  { kind: "rc", title: "RC Speed Battle", label: "THREE KIT TIERS", detail: "Build the race bot and matching remote together, with a choice of three power and control tiers.", href: "/projects/rc-speed-battle" },
  { kind: "drone", title: "Drone Projects", label: "CUSTOM ENQUIRY", detail: "Have a drone idea? Tell me what you want to build and I can help scope a suitable parts list.", href: "/projects/drone" },
];

export function HomeProjectShowcase() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointerInsideRef = useRef(false);
  const focusInsideRef = useRef(false);
  const touchActiveRef = useRef(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const advance = () => {
      if (document.hidden || pointerInsideRef.current || focusInsideRef.current || touchActiveRef.current) return;

      const slides = Array.from(viewport.querySelectorAll<HTMLElement>(".project-showcase-slide"));
      if (slides.length < 2) return;

      const viewportLeft = viewport.getBoundingClientRect().left;
      let activeIndex = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      slides.forEach((slide, index) => {
        const distance = Math.abs(slide.getBoundingClientRect().left - viewportLeft);
        if (distance < closestDistance) {
          closestDistance = distance;
          activeIndex = index;
        }
      });

      const nextSlide = slides[(activeIndex + 1) % slides.length];
      const nextLeft = viewport.scrollLeft
        + nextSlide.getBoundingClientRect().left
        - viewportLeft;

      viewport.scrollTo({ left: nextLeft, behavior: "smooth" });
    };

    const intervalId = window.setInterval(advance, 4_000);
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
        tabIndex={0}
        onMouseEnter={() => { pointerInsideRef.current = true; }}
        onMouseLeave={() => { pointerInsideRef.current = false; }}
        onFocusCapture={() => { focusInsideRef.current = true; }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            focusInsideRef.current = false;
          }
        }}
        onTouchStart={() => { touchActiveRef.current = true; }}
        onTouchEnd={() => { touchActiveRef.current = false; }}
        onTouchCancel={() => { touchActiveRef.current = false; }}
      >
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
