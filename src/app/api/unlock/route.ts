import { NextResponse } from "next/server";
import { z } from "zod";
import { guestAccessToken } from "@/lib/guest-access";

const schema = z.object({ password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  const expectedPassword = process.env.GUEST_SITE_PASSWORD;
  if (!expectedPassword) return NextResponse.json({ ok: true });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.password !== expectedPassword) {
    return NextResponse.json({ error: "That password did not work." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("guest_access", await guestAccessToken(expectedPassword), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return response;
}
