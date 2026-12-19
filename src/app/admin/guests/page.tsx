import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminUser } from "@/lib/supabase-auth";
import GuestManager from "@/components/GuestManager";
import { loadGuestData } from "./actions";

export default async function AdminGuestsPage() {
  await connection();
  const adminUser = await getAdminUser();
  if (!adminUser) redirect("/admin/login");

  const result = await loadGuestData();

  return (
    <section className="admin-shell">
      <p className="eyebrow" style={{ textAlign: "left" }}>
        Private Dashboard · Signed in as {adminUser.email}
      </p>
      <h1>Guests &amp; RSVPs</h1>
      <p className="section-copy" style={{ marginLeft: 0, textAlign: "left" }}>
        Households, invite codes, plus-ones, meals, dietary needs, room-booking
        status, and manual RSVPs for anyone who replies by phone or text.
      </p>
      <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
        <Link className="button" href="/admin">← Back to Dashboard</Link>
      </div>

      {result.ok && result.data ? (
        <GuestManager households={result.data.households} events={result.data.events} />
      ) : (
        <p className="status-message" role="alert">
          {result.ok ? "Guest list is unavailable right now." : result.error}
        </p>
      )}
    </section>
  );
}
