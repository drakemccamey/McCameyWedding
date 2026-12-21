import { NextResponse } from "next/server";
import { z } from "zod";
import { sendAdminNotification, sendRsvpConfirmation } from "@/lib/email";
import { getSupabaseAdmin, setupMessage } from "@/lib/supabase-server";

const schema = z.object({
  householdId: z.string().uuid(),
  email: z.string().email(),
  phone: z.string().max(40).optional().default(""),
  responses: z.array(
    z.object({
      guestId: z.string().uuid(),
      eventId: z.string().min(1),
      attending: z.boolean(),
      mealChoice: z.string().max(120).optional().default(""),
      dietaryRestrictions: z.string().max(500).optional().default(""),
    }),
  ).min(1),
  customAnswers: z.record(z.string(), z.string().max(1000)).optional().default({}),
});

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: setupMessage }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please complete the RSVP form and try again." }, { status: 400 });

  const { householdId, email, phone, responses, customAnswers } = parsed.data;

  const { data: household, error: householdError } = await supabase
    .from("households")
    .update({ email, phone, rsvp_submitted_at: new Date().toISOString(), custom_answers: customAnswers })
    .eq("id", householdId)
    .select("id,name")
    .single();

  if (householdError || !household) {
    return NextResponse.json({ error: "We could not save your RSVP." }, { status: 500 });
  }

  for (const response of responses) {
    await supabase
      .from("guests")
      .update({
        email,
        phone,
        meal_choice: response.mealChoice || null,
        dietary_restrictions: response.dietaryRestrictions || null,
      })
      .eq("id", response.guestId)
      .eq("household_id", householdId);

    if (z.string().uuid().safeParse(response.eventId).success) {
      await supabase.from("rsvps").upsert(
        {
          household_id: householdId,
          guest_id: response.guestId,
          event_id: response.eventId,
          attending: response.attending,
          meal_choice: response.mealChoice || null,
          dietary_restrictions: response.dietaryRestrictions || null,
          responded_at: new Date().toISOString(),
        },
        { onConflict: "guest_id,event_id" },
      );
    }
  }

  await sendRsvpConfirmation(email, household.name).catch(() => ({ sent: false }));

  const [{ data: guestRows }, { data: eventRows }] = await Promise.all([
    supabase.from("guests").select("id,first_name,last_name").eq("household_id", householdId),
    supabase.from("events").select("id,name"),
  ]);
  const guestName = new Map((guestRows ?? []).map((g) => [g.id, `${g.first_name} ${g.last_name}`.trim()]));
  const eventName = new Map((eventRows ?? []).map((e) => [e.id, e.name]));
  const summary = responses.map((r) => {
    const who = guestName.get(r.guestId) || "A guest";
    const what = eventName.get(r.eventId) || "an event";
    const meal = r.mealChoice ? ` Meal: ${r.mealChoice}.` : "";
    const dietary = r.dietaryRestrictions ? ` Dietary: ${r.dietaryRestrictions}.` : "";
    return `${who} — ${what}: ${r.attending ? "attending" : "declined"}.${meal}${dietary}`;
  });
  await sendAdminNotification(`New RSVP: ${household.name}`, [
    `${household.name} just submitted their RSVP.`,
    ...summary,
    `Contact: ${email}${phone ? `, ${phone}` : ""}`,
  ]).catch(() => ({ sent: false }));
  return NextResponse.json({ ok: true });
}
