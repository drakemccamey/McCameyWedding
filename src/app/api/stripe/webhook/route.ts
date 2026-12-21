import { NextResponse } from "next/server";
import Stripe from "stripe";
import { sendAdminNotification } from "@/lib/email";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeKey || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 400 });

  const stripe = new Stripe(stripeKey);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: existing } = await supabase
        .from("gifts")
        .select("status")
        .eq("stripe_checkout_session_id", session.id)
        .maybeSingle();
      await supabase
        .from("gifts")
        .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
        .eq("stripe_checkout_session_id", session.id);
      if (existing?.status !== "confirmed") {
        const meta = session.metadata ?? {};
        const amount = meta.giftAmountCents
          ? `$${(Number(meta.giftAmountCents) / 100).toFixed(2)}`
          : session.amount_total
            ? `$${(session.amount_total / 100).toFixed(2)}`
            : "A gift";
        await sendAdminNotification(`New card gift: ${amount} from ${meta.donorName || "a guest"}`, [
          `${meta.donorName || "A guest"} just gave ${amount} by card${meta.fundSlug ? ` to the ${meta.fundSlug.replace(/-/g, " ")}` : ""}.`,
          ...(meta.message ? [`Message: "${meta.message}"`] : []),
          ...(meta.donorEmail ? [`Donor email: ${meta.donorEmail}`] : []),
          "Payment is confirmed in Stripe and recorded in the admin dashboard.",
        ]).catch(() => ({ sent: false }));
      }
    }
  }

  return NextResponse.json({ received: true });
}
