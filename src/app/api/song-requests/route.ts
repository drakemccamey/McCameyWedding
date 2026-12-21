import { NextResponse } from "next/server";
import { z } from "zod";
import { sendAdminNotification } from "@/lib/email";
import { getSupabaseAdmin, setupMessage } from "@/lib/supabase-server";

const schema = z.object({
  guestName: z.string().trim().min(1).max(120),
  songTitle: z.string().trim().min(1).max(200),
  artist: z.string().trim().max(200).optional().default(""),
});

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: setupMessage }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter your name and a song." }, { status: 400 });

  const { error } = await supabase.from("song_requests").insert({
    guest_name: parsed.data.guestName,
    song_title: parsed.data.songTitle,
    artist: parsed.data.artist || null,
  });

  if (error) return NextResponse.json({ error: "We could not save that song request." }, { status: 500 });

  await sendAdminNotification(`New song request from ${parsed.data.guestName}`, [
    `${parsed.data.guestName} requested "${parsed.data.songTitle}"${parsed.data.artist ? ` by ${parsed.data.artist}` : ""}.`,
  ]).catch(() => ({ sent: false }));
  return NextResponse.json({ ok: true });
}
