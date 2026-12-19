"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

export function HomeProductCarousel({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  function move(direction: -1 | 1) {
    const viewport = viewportRef.current;
    const firstCard = viewport?.querySelector<HTMLElement>(".kc-product, .preview-product");
    if (!viewport || !firstCard) return;
    const gap = Number.parseFloat(getComputedStyle(viewport).getPropertyValue("--shop-picks-gap")) || 16;
    viewport.scrollBy({ left: direction * (firstCard.getBoundingClientRect().width + gap), behavior: "smooth" });
  }

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      if (paused || !viewportRef.current) return;
      const element = viewportRef.current;
      const firstCard = element.querySelector<HTMLElement>(".kc-product, .preview-product");
      if (!firstCard) return;
      const gap = 16;
      const step = firstCard.getBoundingClientRect().width + gap;
      const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 8;
      element.scrollTo({ left: atEnd ? 0 : element.scrollLeft + step, behavior: "smooth" });
    }, 4200);
    return () => window.clearInterval(interval);
  }, [items.length, paused]);

  return (
    <div className="home-product-carousel-shell" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false); }}>
      <button type="button" className="shop-picks-arrow shop-picks-previous" aria-label="Show previous products" onClick={() => move(-1)}>←</button>
      <div ref={viewportRef} className="product-preview-grid" role="region" aria-label="In-stock catalogue picks. Swipe or scroll to browse." tabIndex={0} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerCancel={() => setPaused(false)} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)}>
        <div className="product-preview-track"><div className="product-preview-group">{items}</div></div>
      </div>
      <button type="button" className="shop-picks-arrow shop-picks-next" aria-label="Show next products" onClick={() => move(1)}>→</button>
    </div>
  );
}
