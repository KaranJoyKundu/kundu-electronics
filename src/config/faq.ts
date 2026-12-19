import { business } from "@/config/business";

/** Answers only restate facts already published elsewhere on the site. Edit freely; never add unverified policy. */
export const faqItems: ReadonlyArray<{ q: string; a: string }> = [
  { q: "Where is the shop and how do I pick up an order?", a: `We are at ${business.contact.publicAddress}. Stock can change, so please message us on WhatsApp before visiting to confirm the part is available.` },
  { q: "How do I know if a product is in stock?", a: "Every product shows a stock status: in stock, low stock, out of stock or availability to confirm. If you need certainty before travelling, contact us and we will check." },
  { q: "Can I pre-order something that is out of stock?", a: "Some items can be pre-ordered. Where that is available, the product page shows the pre-order note and the expected next stock drop of 7 to 14 days." },
  { q: "Which payment methods do you accept?", a: "Cash on delivery is available. bKash and Nagad appear at checkout when they are switched on. Manual mobile payments stay pending until the shop has checked the transaction." },
  { q: "Is the listed price per piece or per pack?", a: "For boxes, kits and bundles, please contact us to confirm the included quantity and whether the price is per piece or per pack before ordering." },
  { q: "How does delivery work?", a: "Khulna-area delivery options are shown at checkout. Check your order before accepting it. Our shipping and returns page has the details." },
  { q: "I cannot find the component I need. What should I do?", a: "Send us the part number, a photo or a short description of your project on WhatsApp. We will help you find a suitable component and check availability." },
  { q: "Can you help with a project or a bulk parts list?", a: "Yes. See the Projects page for robot kits, or use the bulk order inquiry form to send a parts list and quantities." },
];
