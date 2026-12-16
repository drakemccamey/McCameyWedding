"use client";

import { FormEvent, useState } from "react";

export default function UnlockPage() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams(window.location.search).get("next") || "/";
    const response = await fetch("/api/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: String(form.get("password") || "") }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setStatus(data.error || "That password did not work.");
      setBusy(false);
      return;
    }
    window.location.href = next.startsWith("/") ? next : "/";
  }

  return (
    <section className="section narrow" style={{ paddingTop: 180 }}>
      <p className="script-accent">Welcome</p>
      <h2>Amelia &amp; Drake</h2>
      <form className="form-card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="password">Guest password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
          <button className="button primary" type="submit" disabled={busy}>{busy ? "Opening…" : "Enter Website"}</button>
        </div>
        {status ? <p className="status-message">{status}</p> : null}
      </form>
    </section>
  );
}
