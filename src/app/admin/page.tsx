const modules = [
  ["Guests & RSVPs", "Households, plus-ones, meals, dietary needs, contact info, room-booking status, import/export, and private notes."],
  ["Registry & Gifts", "Cash funds, Stripe and Venmo contributions, gift messages, totals, and thank-you tracking."],
  ["Budget", "Estimated vs. actual spending, vendor payments, deposits, deadlines, balances, and receipts."],
  ["Planning Checklist", "Tasks, due dates, owners, and completed or outstanding planning items."],
  ["Website Content", "Edit wording, photos, pages, travel details, events, RSVP questions, FAQs, and navigation."],
  ["Guest Communication", "Announcements, RSVP confirmations, deadline reminders, and emails to guests who have not responded."],
];

export default function AdminPage() {
  const setup = [
    ["Supabase database", Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)],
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
        website content, and guest communication. Admin login and live data turn
        on once Supabase is connected.
      </p>

      <div className="admin-grid">
        {modules.map(([title, description]) => (
          <article className="card" key={title}>
            <h3>{title}</h3>
            <p>{description}</p>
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
