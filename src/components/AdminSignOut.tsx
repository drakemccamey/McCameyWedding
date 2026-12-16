"use client";

import { createBrowserClient } from "@supabase/ssr";

export default function AdminSignOut() {
  async function signOut() {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    await supabase.auth.signOut();
    window.location.href = "/admin/login";
  }
  return (
    <button className="button" type="button" onClick={signOut}>
      Sign Out
    </button>
  );
}
