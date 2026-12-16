"use client";

import { FormEvent, useState } from "react";
import { funds, site } from "@/lib/site";

export default function RegistryFunds() {
  const [selected, setSelected] = useState(funds[1]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/gifts/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fundSlug: selected.slug,
          amount: Number(form.get("amount")),
          donorName: String(form.get("donorName") || ""),
          donorEmail: String(form.get("donorEmail") || ""),
          message: String(form.get("message") || ""),
          coverFee: form.get("coverFee") === "on",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Card gifts are not ready yet.");
      window.location.href = data.url;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong.");
      setBusy(false);
    }
  }

  async function recordVenmo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/gifts/venmo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fundSlug: selected.slug,
          amount: Number(form.get("amount")),
          donorName: String(form.get("donorName") || ""),
          donorEmail: String(form.get("donorEmail") || ""),
          message: String(form.get("message") || ""),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Venmo gifts are not ready yet.");
      setStatus("Thank you — we recorded your Venmo gift note. Please complete the Venmo payment to finish.");
      formElement.reset();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="card-grid two">
        {funds.map((fund) => (
          <article className="card" key={fund.slug}>
            <h3>{fund.name}</h3>
            <p>{fund.description}</p>
            <button className="button" type="button" onClick={() => setSelected(fund)}>
              {selected.slug === fund.slug ? "Selected" : "Give to This Fund"}
            </button>
          </article>
        ))}
      </div>

      <form className="form-card" onSubmit={checkout}>
        <p className="eyebrow" style={{ textAlign: "left" }}>Selected Fund</p>
        <h2 style={{ fontFamily: "var(--serif)", fontWeight: 500, letterSpacing: ".08em", marginTop: 0 }}>{selected.name}</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="amount">Amount (USD)</label>
            <input id="amount" name="amount" type="number" min="1" step="1" required />
          </div>
          <div className="field">
            <label htmlFor="donorName">Your name</label>
            <input id="donorName" name="donorName" required />
          </div>
          <div className="field">
            <label htmlFor="donorEmail">Email</label>
            <input id="donorEmail" name="donorEmail" type="email" />
          </div>
          <div className="field">
            <label htmlFor="message">Message</label>
            <input id="message" name="message" />
          </div>
        </div>
        <p className="checkbox-row" style={{ marginTop: 20 }}>
          <input id="coverFee" name="coverFee" type="checkbox" />
          <label htmlFor="coverFee">Cover the card processing fee so Amelia &amp; Drake receive the full amount.</label>
        </p>
        <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
          <button className="button primary" type="submit" disabled={busy}>Give by Card</button>
          <button className="button" type="button" disabled={busy} onClick={(event) => {
            const form = event.currentTarget.closest("form");
            if (form) void recordVenmo({ preventDefault() {}, currentTarget: form } as FormEvent<HTMLFormElement>);
          }}>
            Give with Venmo{site.venmoHandle ? ` @${site.venmoHandle.replace(/^@/, "")}` : ""}
          </button>
        </div>
        <p className="form-note">Card payments are processed securely by Stripe. We never see or store card numbers.</p>
        {status ? <p className="status-message">{status}</p> : null}
      </form>
    </>
  );
}
