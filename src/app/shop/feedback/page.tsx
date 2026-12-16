import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback/feedback-form";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Share feedback",
  description: "Share suggestions and feedback with Kundu Electronics.",
};

export default async function FeedbackPage() {
  const supabase = await createServerSupabaseClient();
  let defaultName = "";
  let defaultEmail = "";
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      defaultEmail = user.email ?? "";
      const fullName = user.user_metadata?.full_name ?? user.user_metadata?.name;
      if (typeof fullName === "string") defaultName = fullName;
    }
  }

  return (
    <section className="container feedback-page">
      <div className="feedback-page-heading">
        <span className="section-kicker">KUNDU ELECTRONICS · KHULNA</span>
        <h1>Help us build a better experience.</h1>
        <p>Your suggestions help us improve the catalogue, website, delivery and support for electronics students and makers.</p>
      </div>
      <div className="feedback-layout">
        <FeedbackForm defaultName={defaultName} defaultEmail={defaultEmail} />
        <aside className="feedback-aside">
          <div><span>01</span><h2>We read every message.</h2><p>Your feedback is stored privately for the shop team to review.</p></div>
          <div><span>02</span><h2>Order issue?</h2><p>Add your order number so we can understand which order you are referring to. Never include payment PINs or passwords.</p></div>
          <div><span>03</span><h2>Need a quick answer?</h2><p>For urgent help, use our contact details instead of waiting for a feedback review.</p><a href="/shop/contact">Contact the shop →</a></div>
        </aside>
      </div>
    </section>
  );
}
