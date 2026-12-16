"use client";

import { FormEvent, useState } from "react";

export default function SongRequestForm() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/song-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: String(form.get("guestName") || ""),
          songTitle: String(form.get("songTitle") || ""),
          artist: String(form.get("artist") || ""),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Song requests are not ready yet.");
      setStatus("Thank you — your song request was saved.");
      formElement.reset();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="form-grid">
        <div className="field"><label htmlFor="guestName">Your name</label><input id="guestName" name="guestName" required /></div>
        <div className="field"><label htmlFor="songTitle">Song</label><input id="songTitle" name="songTitle" required /></div>
        <div className="field full"><label htmlFor="artist">Artist</label><input id="artist" name="artist" /></div>
      </div>
      <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
        <button className="button primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Request Song"}</button>
      </div>
      {status ? <p className="status-message">{status}</p> : null}
    </form>
  );
}
