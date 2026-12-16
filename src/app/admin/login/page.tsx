import PageHero from "@/components/PageHero";

export default function AdminLoginPage() {
  return (
    <>
      <PageHero eyebrow="Private" title="Admin Login" intro="Secure admin login will be enabled when Supabase Auth is connected." />
      <section className="section narrow">
        <div className="form-card">
          <div className="field">
            <label htmlFor="admin-email">Email</label>
            <input id="admin-email" type="email" disabled placeholder="Connect Supabase to enable login" />
          </div>
          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="admin-password">Password</label>
            <input id="admin-password" type="password" disabled />
          </div>
          <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
            <button className="button primary" type="button" disabled>Sign In</button>
          </div>
        </div>
      </section>
    </>
  );
}
