"use client";

import { Children, useEffect, useRef, type ReactNode } from "react";

export function HomeProductCarousel({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const track = viewport.querySelector<HTMLElement>(".product-preview-track");
    if (!track) return;
    track.style.setProperty("--marquee-duration", `${Math.max(24, items.length * 5)}s`);
    return () => { track.style.removeProperty("--marquee-duration"); };
  }, [items.length]);

  return (
    <div ref={viewportRef} className="product-preview-grid" role="region" aria-label="Continuously rotating in-stock catalogue picks">
      <div className="product-preview-track">
        <div className="product-preview-group">{items}</div>
        <div className="product-preview-group" aria-hidden="true" inert>{items}</div>
      </div>
    </div>
  );
}
