import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { guestAccessToken } from "@/lib/guest-access";

export async function proxy(request: NextRequest) {
  const password = process.env.GUEST_SITE_PASSWORD;
  if (!password) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/unlock") ||
    pathname.startsWith("/api/unlock") ||
    pathname.startsWith("/api/stripe/webhook") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth")
  ) {
    return NextResponse.next();
  }

  const expected = await guestAccessToken(password);
  const actual = request.cookies.get("guest_access")?.value;
  if (actual === expected) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/unlock";
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
