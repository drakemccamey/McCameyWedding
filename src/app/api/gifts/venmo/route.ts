import { NextResponse } from "next/server";
import { z } from "zod";
import { funds } from "@/lib/site";
import { getSupabaseAdmin, setupMessage } from "@/lib/supabase-server";

const schema = z.object({
  fundSlug: z.string(),
  amount: z.number().positive().max(100000),
  donorName: z.string().trim().min(1).max(120),
  donorEmail: z.string().email().optional().or(z.literal("")),
  message: z.string().max(1000).optional().default(""),
});

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: setupMessage }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a gift amount and your name." }, { status: 400 });

  const fund = funds.find((item) => item.slug === parsed.data.fundSlug);
  if (!fund) return NextResponse.json({ error: "That fund could not be found." }, { status: 404 });

  const { error } = await supabase.from("gifts").insert({
    fund_slug: fund.slug,
    donor_name: parsed.data.donorName,
    donor_email: parsed.data.donorEmail || null,
    amount_cents: Math.round(parsed.data.amount * 100),
    message: parsed.data.message || null,
    payment_method: "venmo",
    status: "pending_manual_confirmation",
  });

  if (error) return NextResponse.json({ error: "We could not record that gift note." }, { status: 500 });
  return NextResponse.json({ ok: true, venmoHandle: process.env.NEXT_PUBLIC_VENMO_HANDLE || "" });
}
