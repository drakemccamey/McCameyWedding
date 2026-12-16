"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("sending");
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setStatus("error");
      setMessage(error.message);
    } else {
      setStatus("sent");
      setMessage("Check your email for a sign-in link. It expires soon, so open it on this device.");
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="field">
        <label htmlFor="admin-email">Email</label>
        <input
          id="admin-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <p className="section-copy" style={{ marginLeft: 0, textAlign: "left" }}>
        No password to remember. We email you a one-time sign-in link. Only
        approved admin emails can open the dashboard.
      </p>
      <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
        <button className="button primary" type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Email Me a Sign-In Link"}
        </button>
      </div>
      {message ? <p role="status">{message}</p> : null}
    </form>
  );
}
