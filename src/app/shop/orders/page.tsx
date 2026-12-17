import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const metadata = { title: "Your orders" };

export default async function OrdersIndexPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/shop/account/login?next=%2Fshop%2Forders");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/shop/account/login?next=%2Fshop%2Forders");
  redirect("/shop/account");
}
