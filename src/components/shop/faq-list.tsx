import { JsonLd } from "@/components/ui/json-ld";
import { faqItems } from "@/config/faq";

/** Native <details> accordion: keyboard accessible, works without JavaScript. */
export function FaqList({ limit }: { limit?: number }) {
  const items = limit ? faqItems.slice(0, limit) : faqItems;
  return (
    <>
      <div className="faq-list">
        {items.map((item) => (
          <details className="faq-item kc-card" key={item.q}>
            <summary>{item.q}</summary>
            <p className="faq-answer">{item.a}</p>
          </details>
        ))}
      </div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) }} />
    </>
  );
}
