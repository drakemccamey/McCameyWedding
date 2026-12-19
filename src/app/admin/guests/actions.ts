"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminUser } from "@/lib/supabase-auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { CSV_COLUMNS, toCsv } from "@/lib/guest-csv";
import type {
  ActionResult,
  AdminEvent,
  AdminHousehold,
  HouseholdInput,
  ImportRow,
} from "@/lib/guest-admin-types";

type Db = NonNullable<ReturnType<typeof getSupabaseAdmin>>;

async function requireAdmin(): Promise<{ db: Db } | { error: string }> {
  const admin = await getAdminUser();
  if (!admin) return { error: "You are not signed in as an admin. Refresh and sign in again." };
  const db = getSupabaseAdmin();
  if (!db) return { error: "Database is not connected yet (missing Supabase secret key)." };
  return { db };
}

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomCode(name: string): string {
  const slug = name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8) || "GUEST";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return `${slug}-${suffix}`;
}

async function uniqueCode(db: Db, name: string, excludeId?: string): Promise<string> {
  for (let attempt = 0; attempt < 25; attempt++) {
    const code = randomCode(name);
    let query = db.from("households").select("id").eq("invite_code", code);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return code;
  }
  throw new Error("Could not generate a unique invite code. Try again.");
}

export async function loadGuestData(): Promise<
  ActionResult<{ households: AdminHousehold[]; events: AdminEvent[] }>
> {
  const auth = await requireAdmin();
  if ("error" in auth) return { ok: false, error: auth.error };
  const { db } = auth;

  const [households, guests, events, invitations, rsvps] = await Promise.all([
    db.from("households").select("*").order("name"),
    db.from("guests").select("*").order("sort_order"),
    db.from("events").select("id,name").order("sort_order"),
    db.from("event_invitations").select("household_id,event_id"),
    db.from("rsvps").select("household_id,guest_id,event_id,attending,meal_choice,dietary_restrictions"),
  ]);
  const failed = [households, guests, events, invitations, rsvps].find((r) => r.error);
  if (failed?.error) {
    console.error("loadGuestData failed", failed.error);
    return { ok: false, error: "Could not load the guest list. Try refreshing." };
  }

  const result: AdminHousehold[] = (households.data ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    invite_code: h.invite_code,
    email: h.email,
    phone: h.phone,
    mailing_address: h.mailing_address,
    room_booked: h.room_booked,
    room_booking_notes: h.room_booking_notes,
    private_notes: h.private_notes,
    rsvp_submitted_at: h.rsvp_submitted_at,
    guests: (guests.data ?? [])
      .filter((g) => g.household_id === h.id)
      .map((g) => ({
        id: g.id,
        first_name: g.first_name,
        last_name: g.last_name,
        email: g.email,
        phone: g.phone,
        is_plus_one: g.is_plus_one,
        plus_one_approved: g.plus_one_approved,
        meal_choice: g.meal_choice,
        dietary_restrictions: g.dietary_restrictions,
        private_notes: g.private_notes,
        sort_order: g.sort_order,
      })),
    event_ids: (invitations.data ?? [])
      .filter((i) => i.household_id === h.id)
      .map((i) => i.event_id),
    rsvps: (rsvps.data ?? [])
      .filter((r) => r.household_id === h.id)
      .map((r) => ({
        guest_id: r.guest_id,
        event_id: r.event_id,
        attending: r.attending,
        meal_choice: r.meal_choice,
        dietary_restrictions: r.dietary_restrictions,
      })),
  }));

  return { ok: true, data: { households: result, events: events.data ?? [] } };
}

const guestSchema = z.object({
  id: z.string().uuid().optional(),
  first_name: z.string().trim().min(1, "Every guest needs a first name.").max(80),
  last_name: z.string().trim().min(1, "Every guest needs a last name.").max(80),
  email: z.string().trim().max(200).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  is_plus_one: z.boolean(),
  plus_one_approved: z.boolean(),
  meal_choice: z.string().trim().max(120).optional().default(""),
  dietary_restrictions: z.string().trim().max(500).optional().default(""),
  private_notes: z.string().trim().max(1000).optional().default(""),
});

const householdSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Household name is required.").max(160),
  invite_code: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .regex(/^[A-Z0-9-]*$/, "Invite codes can only use letters, numbers and dashes.")
    .optional()
    .default(""),
  email: z.string().trim().max(200).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  mailing_address: z.string().trim().max(500).optional().default(""),
  room_booked: z.boolean(),
  room_booking_notes: z.string().trim().max(1000).optional().default(""),
  private_notes: z.string().trim().max(2000).optional().default(""),
  event_ids: z.array(z.string().uuid()).max(50),
  guests: z.array(guestSchema).min(1, "Add at least one guest.").max(30),
});

const emptyToNull = (v: string) => (v.trim() ? v.trim() : null);

export async function saveHousehold(
  input: HouseholdInput,
): Promise<ActionResult<{ id: string; invite_code: string }>> {
  const auth = await requireAdmin();
  if ("error" in auth) return { ok: false, error: auth.error };
  const { db } = auth;

  const parsed = householdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  const data = parsed.data;

  // Validate event ids exist.
  if (data.event_ids.length) {
    const { data: found } = await db.from("events").select("id").in("id", data.event_ids);
    if ((found ?? []).length !== new Set(data.event_ids).size) {
      return { ok: false, error: "One of the selected events no longer exists. Refresh and try again." };
    }
  }

  const inviteCode = data.invite_code || (await uniqueCode(db, data.name, data.id));
  const householdFields = {
    name: data.name,
    invite_code: inviteCode,
    email: emptyToNull(data.email),
    phone: emptyToNull(data.phone),
    mailing_address: emptyToNull(data.mailing_address),
    room_booked: data.room_booked,
    room_booking_notes: emptyToNull(data.room_booking_notes),
    private_notes: emptyToNull(data.private_notes),
    updated_at: new Date().toISOString(),
  };

  let householdId: string;
  if (data.id) {
    householdId = data.id;
    const { error } = await db.from("households").update(householdFields).eq("id", householdId);
    if (error) {
      if (error.code === "23505") return { ok: false, error: `Invite code ${inviteCode} is already used by another household.` };
      console.error("saveHousehold update failed", error);
      return { ok: false, error: "Could not save that household. Try again." };
    }
  } else {
    const { data: created, error } = await db
      .from("households")
      .insert(householdFields)
      .select("id")
      .single();
    if (error || !created) {
      if (error?.code === "23505") return { ok: false, error: `Invite code ${inviteCode} is already used by another household.` };
      console.error("saveHousehold insert failed", error);
      return { ok: false, error: "Could not create that household. Try again." };
    }
    householdId = created.id;
  }

  // Sync guests: delete removed, update kept, insert new.
  const { data: existing } = await db.from("guests").select("id").eq("household_id", householdId);
  const keepIds = new Set(data.guests.map((g) => g.id).filter(Boolean));
  const removed = (existing ?? []).map((g) => g.id).filter((id) => !keepIds.has(id));
  if (removed.length) {
    const { error } = await db.from("guests").delete().in("id", removed).eq("household_id", householdId);
    if (error) return { ok: false, error: "Household saved, but removing a guest failed. Refresh to check." };
  }
  for (const [index, guest] of data.guests.entries()) {
    const fields = {
      household_id: householdId,
      first_name: guest.first_name,
      last_name: guest.last_name,
      email: emptyToNull(guest.email),
      phone: emptyToNull(guest.phone),
      is_plus_one: guest.is_plus_one,
      plus_one_approved: guest.plus_one_approved,
      meal_choice: emptyToNull(guest.meal_choice),
      dietary_restrictions: emptyToNull(guest.dietary_restrictions),
      private_notes: emptyToNull(guest.private_notes),
      sort_order: index,
      updated_at: new Date().toISOString(),
    };
    const { error } = guest.id
      ? await db.from("guests").update(fields).eq("id", guest.id).eq("household_id", householdId)
      : await db.from("guests").insert(fields);
    if (error) {
      console.error("saveHousehold guest failed", error);
      return { ok: false, error: `Household saved, but guest ${guest.first_name} ${guest.last_name} failed to save. Refresh to check.` };
    }
  }

  // Sync event invitations.
  await db.from("event_invitations").delete().eq("household_id", householdId);
  if (data.event_ids.length) {
    const { error } = await db.from("event_invitations").insert(
      [...new Set(data.event_ids)].map((event_id) => ({ household_id: householdId, event_id })),
    );
    if (error) return { ok: false, error: "Household saved, but event invitations failed. Refresh to check." };
  }

  revalidatePath("/admin/guests");
  return {
    ok: true,
    data: { id: householdId, invite_code: inviteCode },
    message: data.id ? "Household updated." : `Household added. Invite code: ${inviteCode}`,
  };
}

export async function deleteHousehold(id: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) return { ok: false, error: auth.error };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Invalid household." };
  const { error } = await auth.db.from("households").delete().eq("id", id);
  if (error) {
    console.error("deleteHousehold failed", error);
    return { ok: false, error: "Could not delete that household. Try again." };
  }
  revalidatePath("/admin/guests");
  return { ok: true, message: "Household deleted." };
}

export async function regenerateInviteCode(id: string): Promise<ActionResult<{ invite_code: string }>> {
  const auth = await requireAdmin();
  if ("error" in auth) return { ok: false, error: auth.error };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Invalid household." };
  const { data: household } = await auth.db.from("households").select("name").eq("id", id).maybeSingle();
  if (!household) return { ok: false, error: "Household not found. Refresh and try again." };
  const code = await uniqueCode(auth.db, household.name, id);
  const { error } = await auth.db
    .from("households")
    .update({ invite_code: code, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, error: "Could not regenerate the invite code. Try again." };
  revalidatePath("/admin/guests");
  return { ok: true, data: { invite_code: code }, message: `New invite code: ${code}` };
}

const rsvpSchema = z.object({
  householdId: z.string().uuid(),
  guestId: z.string().uuid(),
  eventId: z.string().uuid(),
  status: z.enum(["attending", "declined", "pending"]),
  mealChoice: z.string().trim().max(120).optional().default(""),
  dietaryRestrictions: z.string().trim().max(500).optional().default(""),
});

export async function setManualRsvp(input: z.infer<typeof rsvpSchema>): Promise<ActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) return { ok: false, error: auth.error };
  const { db } = auth;
  const parsed = rsvpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the RSVP details and try again." };
  const { householdId, guestId, eventId, status, mealChoice, dietaryRestrictions } = parsed.data;

  const [{ data: guest }, { data: invitation }] = await Promise.all([
    db.from("guests").select("id").eq("id", guestId).eq("household_id", householdId).maybeSingle(),
    db.from("event_invitations").select("event_id").eq("household_id", householdId).eq("event_id", eventId).maybeSingle(),
  ]);
  if (!guest) return { ok: false, error: "Guest not found in that household. Refresh and try again." };
  if (!invitation) return { ok: false, error: "That household is not invited to this event. Edit the household and tick the event first." };

  if (status === "pending") {
    const { error } = await db.from("rsvps").delete().eq("guest_id", guestId).eq("event_id", eventId);
    if (error) return { ok: false, error: "Could not reset that RSVP. Try again." };
  } else {
    const { error } = await db.from("rsvps").upsert(
      {
        household_id: householdId,
        guest_id: guestId,
        event_id: eventId,
        attending: status === "attending",
        meal_choice: emptyToNull(mealChoice),
        dietary_restrictions: emptyToNull(dietaryRestrictions),
        responded_at: new Date().toISOString(),
      },
      { onConflict: "guest_id,event_id" },
    );
    if (error) {
      console.error("setManualRsvp failed", error);
      return { ok: false, error: "Could not save that RSVP. Try again." };
    }
    await db
      .from("households")
      .update({ rsvp_submitted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", householdId);
  }

  await db
    .from("guests")
    .update({
      meal_choice: emptyToNull(mealChoice),
      dietary_restrictions: emptyToNull(dietaryRestrictions),
      updated_at: new Date().toISOString(),
    })
    .eq("id", guestId);

  revalidatePath("/admin/guests");
  return { ok: true, message: "RSVP saved." };
}

const importRowSchema = z.object({
  household_name: z.string().trim().min(1).max(160),
  invite_code: z.string().trim().toUpperCase().max(40),
  household_email: z.string().trim().max(200),
  household_phone: z.string().trim().max(40),
  mailing_address: z.string().trim().max(500),
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  guest_email: z.string().trim().max(200),
  guest_phone: z.string().trim().max(40),
  is_plus_one: z.boolean(),
  plus_one_approved: z.boolean(),
  meal_choice: z.string().trim().max(120),
  dietary_restrictions: z.string().trim().max(500),
  events: z.string().trim().max(500),
  room_booked: z.boolean(),
  private_notes: z.string().trim().max(2000),
});

export async function importGuests(
  rows: ImportRow[],
): Promise<ActionResult<{ householdsCreated: number; guestsAdded: number; guestsUpdated: number; warnings: string[] }>> {
  const auth = await requireAdmin();
  if ("error" in auth) return { ok: false, error: auth.error };
  const { db } = auth;
  const parsed = z.array(importRowSchema).min(1).max(1000).safeParse(rows);
  if (!parsed.success) return { ok: false, error: "Import data looks invalid. Re-check the preview and try again." };

  const { data: events } = await db.from("events").select("id,name").order("sort_order");
  const eventByName = new Map((events ?? []).map((e) => [e.name.toLowerCase(), e.id]));
  const warnings: string[] = [];
  let householdsCreated = 0;
  let guestsAdded = 0;
  let guestsUpdated = 0;

  // Group rows by invite code if present, else household name.
  const groups = new Map<string, ImportRow[]>();
  for (const row of parsed.data) {
    const key = row.invite_code || row.household_name.toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  for (const group of groups.values()) {
    const first = group[0];
    let household: { id: string; name: string } | null = null;
    if (first.invite_code) {
      const { data } = await db.from("households").select("id,name").eq("invite_code", first.invite_code).maybeSingle();
      household = data;
    }
    if (!household) {
      const { data } = await db.from("households").select("id,name").ilike("name", first.household_name).limit(1).maybeSingle();
      household = data;
    }

    const eventNames = [...new Set(group.flatMap((r) => r.events.split(";").map((s) => s.trim()).filter(Boolean)))];
    const eventIds: string[] = [];
    for (const name of eventNames) {
      const id = eventByName.get(name.toLowerCase());
      if (id) eventIds.push(id);
      else warnings.push(`Unknown event "${name}" for ${first.household_name} — skipped.`);
    }

    if (!household) {
      const code = first.invite_code || (await uniqueCode(db, first.household_name));
      const { data: created, error } = await db
        .from("households")
        .insert({
          name: first.household_name,
          invite_code: code,
          email: emptyToNull(first.household_email),
          phone: emptyToNull(first.household_phone),
          mailing_address: emptyToNull(first.mailing_address),
          room_booked: group.some((r) => r.room_booked),
          private_notes: emptyToNull(first.private_notes),
        })
        .select("id,name")
        .single();
      if (error || !created) {
        warnings.push(`Could not create household ${first.household_name}${error?.code === "23505" ? ` (invite code ${code} already in use)` : ""}.`);
        continue;
      }
      household = created;
      householdsCreated++;
      const inviteIds = eventIds.length ? eventIds : (events ?? []).map((e) => e.id);
      if (inviteIds.length) {
        await db.from("event_invitations").insert(inviteIds.map((event_id) => ({ household_id: household!.id, event_id })));
      }
    } else if (eventIds.length) {
      await db
        .from("event_invitations")
        .upsert(eventIds.map((event_id) => ({ household_id: household!.id, event_id })), {
          onConflict: "household_id,event_id",
          ignoreDuplicates: true,
        });
    }

    const { data: existingGuests } = await db
      .from("guests")
      .select("id,first_name,last_name,sort_order")
      .eq("household_id", household.id);
    let nextSort = Math.max(-1, ...(existingGuests ?? []).map((g) => g.sort_order)) + 1;

    for (const row of group) {
      const fields = {
        household_id: household.id,
        first_name: row.first_name,
        last_name: row.last_name,
        email: emptyToNull(row.guest_email),
        phone: emptyToNull(row.guest_phone),
        is_plus_one: row.is_plus_one,
        plus_one_approved: row.plus_one_approved,
        meal_choice: emptyToNull(row.meal_choice),
        dietary_restrictions: emptyToNull(row.dietary_restrictions),
        updated_at: new Date().toISOString(),
      };
      const match = (existingGuests ?? []).find(
        (g) =>
          g.first_name.toLowerCase() === row.first_name.toLowerCase() &&
          g.last_name.toLowerCase() === row.last_name.toLowerCase(),
      );
      if (match) {
        const { error } = await db.from("guests").update(fields).eq("id", match.id);
        if (error) warnings.push(`Could not update ${row.first_name} ${row.last_name}.`);
        else guestsUpdated++;
      } else {
        const { error } = await db.from("guests").insert({ ...fields, sort_order: nextSort++ });
        if (error) warnings.push(`Could not add ${row.first_name} ${row.last_name}.`);
        else guestsAdded++;
      }
    }
  }

  revalidatePath("/admin/guests");
  return {
    ok: true,
    data: { householdsCreated, guestsAdded, guestsUpdated, warnings },
    message: `Imported: ${householdsCreated} new household(s), ${guestsAdded} guest(s) added, ${guestsUpdated} updated.`,
  };
}

export async function exportGuestsCsv(): Promise<ActionResult<{ csv: string }>> {
  const loaded = await loadGuestData();
  if (!loaded.ok || !loaded.data) return { ok: false, error: loaded.ok ? "No data." : loaded.error };
  const { households, events } = loaded.data;
  const eventName = new Map(events.map((e) => [e.id, e.name]));

  const rows: (string | boolean | null)[][] = [
    [...CSV_COLUMNS, ...events.map((e) => `rsvp_${e.name.toLowerCase().replace(/\s+/g, "_")}`), "room_booking_notes", "rsvp_submitted_at"],
  ];
  for (const h of households) {
    for (const g of h.guests) {
      rows.push([
        h.name,
        h.invite_code,
        h.email,
        h.phone,
        h.mailing_address,
        g.first_name,
        g.last_name,
        g.email,
        g.phone,
        g.is_plus_one,
        g.plus_one_approved,
        g.meal_choice,
        g.dietary_restrictions,
        h.event_ids.map((id) => eventName.get(id)).filter(Boolean).join(";"),
        h.room_booked,
        h.private_notes,
        ...events.map((e) => {
          if (!h.event_ids.includes(e.id)) return "not invited";
          const rsvp = h.rsvps.find((r) => r.guest_id === g.id && r.event_id === e.id);
          return rsvp ? (rsvp.attending ? "attending" : "declined") : "pending";
        }),
        h.room_booking_notes,
        h.rsvp_submitted_at,
      ]);
    }
  }
  return { ok: true, data: { csv: toCsv(rows) } };
}
