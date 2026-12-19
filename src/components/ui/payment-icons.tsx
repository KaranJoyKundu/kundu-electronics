import { business } from "@/config/business";

/** Text-based payment badges (no third-party logos). Only methods the shop has enabled are listed as ready. */
export function PaymentIcons({ methods }: { methods: ReadonlyArray<"bkash" | "nagad"> }) {
  const items = [
    { key: "cod", label: "Cash on delivery", mark: "COD" },
    ...methods.map((method) => method === "bkash" ? { key: "bkash", label: "bKash", mark: "bKash" } : { key: "nagad", label: "Nagad", mark: "Nagad" }),
  ];
  return (
    <ul className="pay-icons" aria-label={`Payment methods: ${items.map((item) => item.label).join(", ")}`}>
      {items.map((item) => <li key={item.key} className={`pay-icon pay-icon-${item.key}`} title={item.label}>{item.mark}</li>)}
      <li className="pay-icon pay-icon-currency" title={business.currency.code} aria-hidden="true">{business.currency.symbol}</li>
    </ul>
  );
}
