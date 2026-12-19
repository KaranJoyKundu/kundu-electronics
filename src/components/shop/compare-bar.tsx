"use client";

import { useEffect, useRef, useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { StockPill } from "@/components/shop/product-card";
import { useLanguage } from "@/components/ui/language-provider";
import { productHref } from "@/config/links";
import { discountPercent, formatPriceLocalised } from "@/lib/format";
import { compareStore, useListStore } from "@/lib/stores/list-store";

export function CompareBar() {
  const items = useListStore(compareStore);
  const { t, lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const empty = items.length === 0;
  const showDialog = open && !empty;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showDialog && !dialog.open) dialog.showModal();
    if (!showDialog && dialog.open) dialog.close();
  }, [showDialog]);

  if (empty) return null;

  const rows: Array<{ label: string; render: (index: number) => React.ReactNode }> = [
    { label: "Price", render: (i) => {
      const p = items[i];
      const percent = p.priceBdt !== null && p.compareAtPriceBdt ? discountPercent(p.compareAtPriceBdt, p.priceBdt) : 0;
      return <><strong>{formatPriceLocalised(p.priceBdt, lang)}</strong>{percent > 0 && p.compareAtPriceBdt ? <del>{formatPriceLocalised(p.compareAtPriceBdt, lang)}</del> : null}</>;
    } },
    { label: "Availability", render: (i) => <StockPill availability={items[i].availability} /> },
    { label: t("product.sku"), render: (i) => items[i].sku || "Not listed" },
    { label: "Category", render: (i) => items[i].category.replaceAll("-", " ") },
    { label: "Brand", render: (i) => items[i].brand || "Not listed" },
  ];

  return (
    <>
      <div className="kc-comparebar" role="region" aria-label={t("compare.title")}>
        <div className="kc-comparebar-items">
          {items.map((item) => (
            <span className="kc-comparebar-chip" key={item.id}>
              <span className="kc-comparebar-name">{item.name}</span>
              <button type="button" aria-label={`Remove ${item.name} from comparison`} onClick={() => compareStore.remove(item.id)}>×</button>
            </span>
          ))}
        </div>
        <div className="kc-comparebar-actions">
          <button type="button" className="text-link" onClick={() => compareStore.clear()}>{t("compare.clear")}</button>
          <button type="button" className="button button-primary" disabled={items.length < 2} onClick={() => setOpen(true)}>{t("compare.title")} ({lang === "bn" ? new Intl.NumberFormat("bn-BD").format(items.length) : items.length})</button>
        </div>
      </div>
      <dialog ref={dialogRef} className="kc-dialog kc-comparedialog" aria-label={t("compare.title")} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === dialogRef.current) setOpen(false); }}>
        <div className="kc-dialog-inner kc-compare-inner">
          <button type="button" className="kc-dialog-close" aria-label={t("common.close")} onClick={() => setOpen(false)}>×</button>
          <h2>{t("compare.title")}</h2>
          <div className="kc-compare-scroll">
            <table className="kc-compare-table">
              <thead>
                <tr><th scope="col"><span className="visually-hidden">Attribute</span></th>{items.map((item) => (
                  <th scope="col" key={item.id}>
                    <div className="kc-compare-photo"><ProductPhoto name={item.name} sku={item.sku} category={item.category} imageSrc={item.image} sizes="160px" /></div>
                    <a href={productHref(item.slug)}>{item.name}</a>
                  </th>
                ))}</tr>
              </thead>
              <tbody>
                {rows.map((row) => <tr key={row.label}><th scope="row">{row.label}</th>{items.map((item, index) => <td key={item.id}>{row.render(index)}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </>
  );
}
