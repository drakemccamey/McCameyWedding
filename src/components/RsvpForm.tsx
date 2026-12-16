"use client";

import { FormEvent, useState } from "react";

type Guest = {
  id: string;
  first_name: string;
  last_name: string;
  is_plus_one?: boolean;
  meal_choice?: string | null;
  dietary_restrictions?: string | null;
};

type Household = {
  id: string;
  name: string;
  guests: Guest[];
  events: { id: string; name: string; starts_at: string | null; location: string | null }[];
};

export default function RsvpForm() {
  const [query, setQuery] = useState("");
  const [household, setHousehold] = useState<Household | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not find that invitation.");
      setHousehold(data.household);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!household) return;
    setBusy(true);
    setStatus("");
    const form = new FormData(event.currentTarget);
    const responses = household.guests.flatMap((guest) =>
      household.events.map((weddingEvent) => ({
        guestId: guest.id,
        eventId: weddingEvent.id,
        attending: form.get(`attending-${guest.id}-${weddingEvent.id}`) === "yes",
        mealChoice: String(form.get(`meal-${guest.id}`) || ""),
        dietaryRestrictions: String(form.get(`dietary-${guest.id}`) || ""),
      })),
    );

    try {
      const response = await fetch("/api/rsvp/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          email: String(form.get("email") || ""),
          phone: String(form.get("phone") || ""),
          responses,
          customAnswers: {
            songRequest: String(form.get("songRequest") || ""),
            notes: String(form.get("notes") || ""),
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not save your RSVP.");
      setStatus("Thank you — your RSVP has been saved. A confirmation email will be sent if email is configured.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!household) {
    return (
      <form className="form-card" onSubmit={lookup}>
        <div className="field">
          <label htmlFor="rsvp-query">Full name or invitation code</label>
          <input
            id="rsvp-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Jane Smith or A1B2C3"
            required
          />
        </div>
        <p className="form-note">Only invited guests can RSVP. Enter your full name exactly as it appears on your invitation, or use your invitation code.</p>
        <button className="button primary" type="submit" disabled={busy}>
          {busy ? "Searching…" : "Find My Invitation"}
        </button>
        {status ? <p className="status-message">{status}</p> : null}
      </form>
    );
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <h2 style={{ fontFamily: "var(--serif)", fontWeight: 500, letterSpacing: ".08em" }}>{household.name}</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" />
        </div>
      </div>

      {household.guests.map((guest) => (
        <fieldset key={guest.id} style={{ border: "1px solid var(--ivory-faint)", marginTop: 28, padding: 24 }}>
          <legend style={{ padding: "0 10px", fontFamily: "var(--serif)", fontSize: "1.35rem" }}>
            {guest.first_name} {guest.last_name}{guest.is_plus_one ? " (Plus-One)" : ""}
          </legend>
          <div className="form-grid">
            {household.events.map((weddingEvent) => (
              <div className="field" key={weddingEvent.id}>
                <label htmlFor={`attending-${guest.id}-${weddingEvent.id}`}>{weddingEvent.name}</label>
                <select id={`attending-${guest.id}-${weddingEvent.id}`} name={`attending-${guest.id}-${weddingEvent.id}`} required>
                  <option value="">Select one</option>
                  <option value="yes">Joyfully accepts</option>
                  <option value="no">Regretfully declines</option>
                </select>
              </div>
            ))}
            <div className="field">
              <label htmlFor={`meal-${guest.id}`}>Meal selection</label>
              <input id={`meal-${guest.id}`} name={`meal-${guest.id}`} placeholder="Meal options coming soon" />
            </div>
            <div className="field full">
              <label htmlFor={`dietary-${guest.id}`}>Dietary restrictions or allergies</label>
              <input id={`dietary-${guest.id}`} name={`dietary-${guest.id}`} />
            </div>
          </div>
        </fieldset>
      ))}

      <div className="form-grid" style={{ marginTop: 24 }}>
        <div className="field">
          <label htmlFor="songRequest">Song request</label>
          <input id="songRequest" name="songRequest" />
        </div>
        <div className="field">
          <label htmlFor="notes">Anything else?</label>
          <input id="notes" name="notes" />
        </div>
      </div>

      <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
        <button className="button primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Submit RSVP"}
        </button>
        <button className="button" type="button" onClick={() => setHousehold(null)}>Start Over</button>
      </div>
      {status ? <p className="status-message">{status}</p> : null}
    </form>
  );
}
