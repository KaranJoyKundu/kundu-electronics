import Link from "next/link";
import { JsonLd } from "@/components/ui/json-ld";
import { SITE_ORIGIN } from "@/config/links";

export interface Crumb { label: string; href?: string; external?: boolean }

export function Breadcrumbs({ items }: { items: readonly Crumb[] }) {
  const list = items.map((item, index) => ({
    "@type": "ListItem", position: index + 1, name: item.label,
    ...(item.href ? { item: item.href.startsWith("http") ? item.href : `${SITE_ORIGIN}${item.href}` } : {}),
  }));
  return (
    <>
      <nav className="breadcrumb-nav" aria-label="Breadcrumb">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <span key={item.label + index} style={{ display: "inline-flex", gap: 8 }}>
              {item.href && !last ? (item.external ? <a href={item.href}>{item.label}</a> : <Link href={item.href}>{item.label}</Link>) : <span aria-current={last ? "page" : undefined}>{item.label}</span>}
              {!last && <span aria-hidden="true">/</span>}
            </span>
          );
        })}
      </nav>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list }} />
    </>
  );
}
