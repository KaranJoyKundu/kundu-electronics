"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/ui/language-provider";

/** Number that counts up the first time it scrolls into view. Respects reduced motion. */
export function CountUp({ value, durationMs = 1200 }: { value: number; durationMs?: number }) {
  const { num } = useLanguage();
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    let frame = 0;
    const start = window.setTimeout(() => setShown(0), 0);
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) return;
      observer.disconnect();
      const began = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - began) / durationMs);
        setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => { window.clearTimeout(start); observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value, durationMs]);
  return <span ref={ref}>{num(shown)}</span>;
}
