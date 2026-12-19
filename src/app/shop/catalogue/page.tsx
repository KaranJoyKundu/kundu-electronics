import { redirect } from "next/navigation";
import { SHOP_PRODUCTS_URL } from "@/config/links";
export default function LegacyCataloguePage() { redirect(SHOP_PRODUCTS_URL); }
