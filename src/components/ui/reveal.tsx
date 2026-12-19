"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Fades children in as they enter the viewport. Content stays visible without JavaScript or with reduced motion. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    node.classList.add("reveal-armed");
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) { node.classList.add("reveal-in"); observer.disconnect(); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
}
