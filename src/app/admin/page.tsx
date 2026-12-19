import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminUser } from "@/lib/supabase-auth";
import AdminSignOut from "@/components/AdminSignOut";

const modules: [string, string, string?][] = [
  ["Guests & RSVPs", "Households, plus-ones, meals, dietary needs, contact info, room-booking status, import/export, and private notes.", "/admin/guests"],
  ["Registry & Gifts", "Cash funds, Stripe and Venmo contributions, gift messages, totals, and thank-you tracking."],
  ["Budget", "Estimated vs. actual spending, vendor payments, deposits, deadlines, balances, and receipts."],
  ["Planning Checklist", "Tasks, due dates, owners, and completed or outstanding planning items."],
  ["Website Content", "Edit wording, photos, pages, travel details, events, RSVP questions, FAQs, and navigation."],
  ["Guest Communication", "Announcements, RSVP confirmations, deadline reminders, and emails to guests who have not responded."],
];

export default async function AdminPage() {
  await connection();
  const adminUser = await getAdminUser();
  if (!adminUser) redirect("/admin/login");
  const setup = [
    ["Supabase database", Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY)],
    ["Stripe card gifts", Boolean(process.env.STRIPE_SECRET_KEY)],
    ["Resend email", Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)],
    ["Funjet booking link", Boolean(process.env.NEXT_PUBLIC_FUNJET_URL)],
    ["Venmo handle", Boolean(process.env.NEXT_PUBLIC_VENMO_HANDLE)],
    ["Guest password", Boolean(process.env.GUEST_SITE_PASSWORD)],
  ] as const;

  return (
    <section className="admin-shell">
      <p className="eyebrow" style={{ textAlign: "left" }}>Private Dashboard</p>
      <h1>Wedding Admin</h1>
      <p className="section-copy" style={{ marginLeft: 0, textAlign: "left" }}>
        This is the control center for guests, RSVPs, gifts, budget, planning,
        website content, and guest communication. Signed in as {adminUser.email}.
      </p>

      <div className="hero-actions" style={{ justifyContent: "flex-start" }}><AdminSignOut /></div>
      <div className="admin-grid">
        {modules.map(([title, description, href]) => (
          <article className="card" key={title}>
            <h3>{title}</h3>
            <p>{description}</p>
            {href ? (
              <Link className="button primary" href={href}>Open Guest Manager</Link>
            ) : (
              <p className="guest-meta">Coming in a later phase.</p>
            )}
          </article>
        ))}
      </div>

      <h2 style={{ fontFamily: "var(--serif)", fontSize: "2.4rem", fontWeight: 500, letterSpacing: ".08em", marginTop: 72 }}>
        Setup Status
      </h2>
      <div className="setup-list">
        {setup.map(([label, ready]) => (
          <div className="setup-item" key={label}>
            <span>{label}</span>
            <span>{ready ? "Connected" : "Not connected yet"}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
