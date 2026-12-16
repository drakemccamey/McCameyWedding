import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, setupMessage } from "@/lib/supabase-server";

const schema = z.object({ query: z.string().trim().min(2).max(120) });

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: setupMessage }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter your full name or invitation code." }, { status: 400 });

  const query = parsed.data.query;
  let householdId: string | null = null;

  const byCode = await supabase
    .from("households")
    .select("id")
    .eq("invite_code", query.toUpperCase())
    .maybeSingle();
  if (byCode.error) {
    console.error("RSVP lookup failed", byCode.error);
    return NextResponse.json({ error: setupMessage }, { status: 503 });
  }
  householdId = byCode.data?.id ?? null;

  if (!householdId) {
    const parts = query.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const first = parts[0];
      const last = parts.slice(1).join(" ");
      const byName = await supabase
        .from("guests")
        .select("household_id")
        .ilike("first_name", first)
        .ilike("last_name", last)
        .limit(1)
        .maybeSingle();
      householdId = byName.data?.household_id ?? null;
    }
  }

  if (!householdId) {
    return NextResponse.json(
      { error: "We could not find that invitation. Check the spelling or try your invitation code." },
      { status: 404 },
    );
  }

  const [{ data: household }, { data: guests }, { data: invitations }] = await Promise.all([
    supabase.from("households").select("id,name").eq("id", householdId).single(),
    supabase
      .from("guests")
      .select("id,first_name,last_name,is_plus_one,meal_choice,dietary_restrictions")
      .eq("household_id", householdId)
      .order("sort_order"),
    supabase
      .from("event_invitations")
      .select("events(id,name,starts_at,location)")
      .eq("household_id", householdId),
  ]);

  const events = (invitations ?? [])
    .map((row) => row.events)
    .filter(Boolean);

  return NextResponse.json({
    household: {
      ...household,
      guests: guests ?? [],
      events: events.length
        ? events
        : [{ id: "wedding-day", name: "Wedding Day", starts_at: "2027-12-02", location: "Barceló Puerto Vallarta" }],
    },
  });
}
