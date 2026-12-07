"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function HomeProductCarousel({ children }: { children: ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const cards = viewport.querySelectorAll<HTMLElement>(".preview-product");
      if (!cards.length) return;

      activeIndexRef.current = (activeIndexRef.current + 1) % cards.length;
      const nextCard = cards[activeIndexRef.current];
      viewport.scrollTo({
        left: activeIndexRef.current === 0 ? 0 : nextCard.offsetLeft - cards[0].offsetLeft,
        behavior: "smooth",
      });
    }, 4_000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div ref={viewportRef} className="product-preview-grid" role="region" aria-label="Rotating in-stock catalogue picks" tabIndex={0}>
      {children}
    </div>
  );
}
