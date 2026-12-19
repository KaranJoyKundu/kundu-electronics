import type { ReactNode } from "react";

/** Re-mounts on every navigation, giving each shop page a short fade-in (disabled for reduced motion in CSS). */
export default function ShopTemplate({ children }: { children: ReactNode }) {
  return <div className="page-transition">{children}</div>;
}
