import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { funds } from "@/lib/site";
import { getSupabaseAdmin, setupMessage } from "@/lib/supabase-server";

const schema = z.object({
  fundSlug: z.string(),
  amount: z.number().positive().max(100000),
  donorName: z.string().trim().min(1).max(120),
  donorEmail: z.string().email().optional().or(z.literal("")),
  message: z.string().max(1000).optional().default(""),
  coverFee: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return NextResponse.json({ error: setupMessage }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a gift amount and your name." }, { status: 400 });

  const fund = funds.find((item) => item.slug === parsed.data.fundSlug);
  if (!fund) return NextResponse.json({ error: "That fund could not be found." }, { status: 404 });

  const amountCents = Math.round(parsed.data.amount * 100);
  const chargeCents = parsed.data.coverFee
    ? Math.ceil((amountCents + 30) / (1 - 0.029))
    : amountCents;

  const stripe = new Stripe(stripeKey);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: parsed.data.donorEmail || undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: chargeCents,
          product_data: {
            name: `${fund.name} — Amelia & Drake`,
            description: parsed.data.message || fund.description,
          },
        },
      },
    ],
    metadata: {
      fundSlug: fund.slug,
      donorName: parsed.data.donorName,
      donorEmail: parsed.data.donorEmail || "",
      giftAmountCents: String(amountCents),
      message: parsed.data.message,
    },
    success_url: `${origin}/registry?gift=success`,
    cancel_url: `${origin}/registry?gift=cancelled`,
  });

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("gifts").insert({
      fund_slug: fund.slug,
      donor_name: parsed.data.donorName,
      donor_email: parsed.data.donorEmail || null,
      amount_cents: amountCents,
      charged_cents: chargeCents,
      message: parsed.data.message || null,
      payment_method: "stripe",
      status: "pending",
      stripe_checkout_session_id: session.id,
    });
  }

  return NextResponse.json({ url: session.url });
}
