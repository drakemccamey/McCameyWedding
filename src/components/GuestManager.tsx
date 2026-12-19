"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteHousehold,
  exportGuestsCsv,
  importGuests,
  regenerateInviteCode,
  saveHousehold,
  setManualRsvp,
} from "@/app/admin/guests/actions";
import { CSV_TEMPLATE, parseImportCsv, type ParsedImport } from "@/lib/guest-csv";
import type {
  AdminEvent,
  AdminHousehold,
  GuestInput,
  HouseholdInput,
} from "@/lib/guest-admin-types";

type Status = "attending" | "declined" | "pending";

function guestStatus(h: AdminHousehold, guestId: string, eventId: string): Status {
  const rsvp = h.rsvps.find((r) => r.guest_id === guestId && r.event_id === eventId);
  if (!rsvp) return "pending";
  return rsvp.attending ? "attending" : "declined";
}

const blankGuest = (): GuestInput => ({
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  is_plus_one: false,
  plus_one_approved: false,
  meal_choice: "",
  dietary_restrictions: "",
  private_notes: "",
});

const blankHousehold = (events: AdminEvent[]): HouseholdInput => ({
  name: "",
  invite_code: "",
  email: "",
  phone: "",
  mailing_address: "",
  room_booked: false,
  room_booking_notes: "",
  private_notes: "",
  event_ids: events.map((e) => e.id),
  guests: [blankGuest()],
});

function toInput(h: AdminHousehold): HouseholdInput {
  return {
    id: h.id,
    name: h.name,
    invite_code: h.invite_code,
    email: h.email ?? "",
    phone: h.phone ?? "",
    mailing_address: h.mailing_address ?? "",
    room_booked: h.room_booked,
    room_booking_notes: h.room_booking_notes ?? "",
    private_notes: h.private_notes ?? "",
    event_ids: [...h.event_ids],
    guests: h.guests.map((g) => ({
      id: g.id,
      first_name: g.first_name,
      last_name: g.last_name,
      email: g.email ?? "",
      phone: g.phone ?? "",
      is_plus_one: g.is_plus_one,
      plus_one_approved: g.plus_one_approved,
      meal_choice: g.meal_choice ?? "",
      dietary_restrictions: g.dietary_restrictions ?? "",
      private_notes: g.private_notes ?? "",
    })),
  };
}

export default function GuestManager({
  households,
  events,
}: {
  households: AdminHousehold[];
  events: AdminEvent[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Status | "room-booked" | "room-open">("all");
  const [filterEventId, setFilterEventId] = useState(events[0]?.id ?? "");
  const [form, setForm] = useState<HouseholdInput | null>(null);
  const [rsvpFor, setRsvpFor] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importPreview, setImportPreview] = useState<ParsedImport | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const allGuests = households.flatMap((h) => h.guests);
    const perEvent = events.map((event) => {
      let invited = 0;
      let attending = 0;
      let declined = 0;
      for (const h of households) {
        if (!h.event_ids.includes(event.id)) continue;
        for (const g of h.guests) {
          invited++;
          const s = guestStatus(h, g.id, event.id);
          if (s === "attending") attending++;
          if (s === "declined") declined++;
        }
      }
      return { event, invited, attending, declined, pending: invited - attending - declined };
    });
    return {
      households: households.length,
      guests: allGuests.length,
      plusOnesApproved: allGuests.filter((g) => g.plus_one_approved).length,
      roomsBooked: households.filter((h) => h.room_booked).length,
      perEvent,
    };
  }, [households, events]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return households.filter((h) => {
      if (q) {
        const haystack = [
          h.name,
          h.invite_code,
          h.email ?? "",
          h.phone ?? "",
          ...h.guests.map((g) => `${g.first_name} ${g.last_name}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (statusFilter === "room-booked") return h.room_booked;
      if (statusFilter === "room-open") return !h.room_booked;
      if (statusFilter !== "all" && filterEventId) {
        if (!h.event_ids.includes(filterEventId)) return false;
        return h.guests.some((g) => guestStatus(h, g.id, filterEventId) === statusFilter);
      }
      return true;
    });
  }, [households, search, statusFilter, filterEventId]);

  function run(action: () => Promise<{ ok: boolean; message?: string; error?: string }>, after?: () => void) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setNotice(result.message ?? "Saved.");
        after?.();
        router.refresh();
      } else {
        setError(result.error ?? "Something went wrong. Try again.");
      }
    });
  }

  function downloadCsv() {
    run(async () => {
      const result = await exportGuestsCsv();
      if (!result.ok || !result.data) return { ok: false, error: result.ok ? "Export failed." : result.error };
      const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "amelia-drake-guest-list.csv";
      a.click();
      URL.revokeObjectURL(url);
      return { ok: true, message: "Guest list downloaded as CSV." };
    });
  }

  function previewImport(text: string) {
    setImportText(text);
    setImportPreview(text.trim() ? parseImportCsv(text) : null);
  }

  return (
    <div className="guest-manager">
      {notice && <p className="status-message" role="status">{notice}</p>}
      {error && <p className="status-message guest-error" role="alert">{error}</p>}

      <div className="guest-stats">
        <div className="card guest-stat"><strong>{stats.households}</strong><span>Households</span></div>
        <div className="card guest-stat"><strong>{stats.guests}</strong><span>Total guests</span></div>
        <div className="card guest-stat"><strong>{stats.plusOnesApproved}</strong><span>Plus-ones approved</span></div>
        <div className="card guest-stat"><strong>{stats.roomsBooked}/{stats.households}</strong><span>Rooms booked</span></div>
      </div>

      {stats.perEvent.length > 0 && (
        <div className="guest-event-stats">
          {stats.perEvent.map(({ event, invited, attending, declined, pending: p }) => (
            <div className="setup-item" key={event.id}>
              <span>{event.name} — {invited} invited</span>
              <span>{attending} attending · {declined} declined · {p} pending</span>
            </div>
          ))}
        </div>
      )}

      <div className="guest-toolbar">
        <div className="field">
          <label htmlFor="guest-search">Search name, code, email or phone</label>
          <input id="guest-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. Smith" />
        </div>
        <div className="field">
          <label htmlFor="guest-event-filter">Event</label>
          <select id="guest-event-filter" value={filterEventId} onChange={(e) => setFilterEventId(e.target.value)}>
            {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="guest-status-filter">Filter</label>
          <select
            id="guest-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          >
            <option value="all">All households</option>
            <option value="attending">Has attending guest</option>
            <option value="declined">Has declined guest</option>
            <option value="pending">Has pending guest</option>
            <option value="room-booked">Room booked</option>
            <option value="room-open">Room not booked</option>
          </select>
        </div>
      </div>

      <div className="hero-actions guest-actions">
        <button className="button primary" type="button" onClick={() => setForm(blankHousehold(events))}>
          + Add Household
        </button>
        <button className="button" type="button" onClick={() => setImportOpen((v) => !v)}>
          Import CSV
        </button>
        <button className="button" type="button" disabled={pending} onClick={downloadCsv}>
          Export CSV
        </button>
      </div>

      {importOpen && (
        <div className="form-card guest-import">
          <h3>Import guests from CSV</h3>
          <p className="form-note">
            One row per guest. Required columns: <code>household_name, first_name, last_name</code>.
            Optional: <code>invite_code, household_email, household_phone, mailing_address, guest_email,
            guest_phone, is_plus_one, plus_one_approved, meal_choice, dietary_restrictions, events,
            room_booked, private_notes</code>. Use yes/no for the yes/no columns. In <code>events</code>,
            list event names separated by semicolons (e.g. <code>Wedding Ceremony;Reception</code>) —
            leave blank to invite a new household to every event. Rows matching an existing household
            (by invite code, else name) add or update its guests instead of duplicating.
          </p>
          <div className="hero-actions guest-actions">
            <button className="button" type="button" onClick={() => previewImport(CSV_TEMPLATE)}>
              Load example
            </button>
            <button className="button" type="button" onClick={() => fileRef.current?.click()}>
              Choose CSV file
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) previewImport(await file.text());
                e.target.value = "";
              }}
            />
          </div>
          <div className="field full">
            <label htmlFor="import-csv">…or paste CSV here</label>
            <textarea
              id="import-csv"
              rows={8}
              value={importText}
              onChange={(e) => previewImport(e.target.value)}
              placeholder={CSV_TEMPLATE}
            />
          </div>
          {importPreview && (
            <div className="guest-import-preview">
              <p className="form-note">
                Preview: {importPreview.rows.length} guest row(s) across {importPreview.householdCount} household(s).
              </p>
              {importPreview.errors.map((e) => <p className="guest-error-text" key={e}>{e}</p>)}
              {importPreview.rows.length > 0 && (
                <ul className="guest-preview-list">
                  {importPreview.rows.slice(0, 12).map((r, i) => (
                    <li key={i}>{r.household_name} — {r.first_name} {r.last_name}{r.plus_one_approved ? " (+1 approved)" : ""}</li>
                  ))}
                  {importPreview.rows.length > 12 && <li>…and {importPreview.rows.length - 12} more</li>}
                </ul>
              )}
              <button
                className="button primary"
                type="button"
                disabled={pending || importPreview.rows.length === 0}
                onClick={() =>
                  run(
                    async () => {
                      const result = await importGuests(importPreview.rows);
                      if (result.ok && result.data?.warnings.length) {
                        return { ok: true, message: `${result.message} Warnings: ${result.data.warnings.join(" ")}` };
                      }
                      return result;
                    },
                    () => {
                      setImportOpen(false);
                      setImportText("");
                      setImportPreview(null);
                    },
                  )
                }
              >
                {pending ? "Importing…" : `Import ${importPreview.rows.length} guest(s)`}
              </button>
            </div>
          )}
        </div>
      )}

      {households.length === 0 && (
        <div className="form-card guest-empty">
          <h3>No households yet</h3>
          <p className="form-note">
            Tap <strong>+ Add Household</strong>, name the household (e.g. “Smith Family”), add each
            guest, tick the events they are invited to, and save — an invite code is generated for
            their RSVP. Or import your whole list from a spreadsheet with <strong>Import CSV</strong>.
          </p>
        </div>
      )}

      <div className="guest-list">
        {visible.map((h) => (
          <article className="card guest-household" key={h.id}>
            <div className="guest-household-head">
              <div>
                <h3>{h.name}</h3>
                <p className="guest-meta">
                  Invite code <strong>{h.invite_code}</strong>
                  {h.email ? ` · ${h.email}` : ""}
                  {h.phone ? ` · ${h.phone}` : ""}
                </p>
                <p className="guest-meta">
                  {h.room_booked ? "Room booked" : "Room not booked yet"}
                  {h.room_booking_notes ? ` — ${h.room_booking_notes}` : ""}
                  {h.rsvp_submitted_at ? " · RSVP submitted" : " · No RSVP yet"}
                </p>
                {h.mailing_address && <p className="guest-meta">{h.mailing_address}</p>}
                {h.private_notes && <p className="guest-meta">Note: {h.private_notes}</p>}
              </div>
              <div className="guest-household-buttons">
                <button className="button" type="button" onClick={() => setForm(toInput(h))}>Edit</button>
                <button
                  className="button"
                  type="button"
                  onClick={() => setRsvpFor(rsvpFor === h.id ? null : h.id)}
                >
                  RSVP
                </button>
                <button
                  className="button"
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`Generate a new invite code for ${h.name}? The old code ${h.invite_code} will stop working.`)) {
                      run(() => regenerateInviteCode(h.id));
                    }
                  }}
                >
                  New Code
                </button>
                <button
                  className="button guest-danger"
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`Delete ${h.name} and all ${h.guests.length} guest(s)? This cannot be undone.`)) {
                      run(() => deleteHousehold(h.id));
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            <ul className="guest-rows">
              {h.guests.map((g) => (
                <li key={g.id}>
                  <div className="guest-row-main">
                    <strong>{g.first_name} {g.last_name}</strong>
                    {g.is_plus_one && <span className="guest-badge">Plus-one</span>}
                    {g.plus_one_approved && <span className="guest-badge">+1 approved</span>}
                    {(g.meal_choice || g.dietary_restrictions) && (
                      <span className="guest-meta">
                        {[g.meal_choice, g.dietary_restrictions].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </div>
                  <div className="guest-pills">
                    {events
                      .filter((e) => h.event_ids.includes(e.id))
                      .map((e) => {
                        const s = guestStatus(h, g.id, e.id);
                        return (
                          <span className={`guest-pill is-${s}`} key={e.id}>
                            {e.name}: {s}
                          </span>
                        );
                      })}
                    {h.event_ids.length === 0 && <span className="guest-meta">Not invited to any event yet</span>}
                  </div>
                </li>
              ))}
            </ul>

            {rsvpFor === h.id && (
              <RsvpOverride
                household={h}
                events={events.filter((e) => h.event_ids.includes(e.id))}
                pending={pending}
                onSave={(guestId, eventId, status, meal, dietary) =>
                  run(() =>
                    setManualRsvp({
                      householdId: h.id,
                      guestId,
                      eventId,
                      status,
                      mealChoice: meal,
                      dietaryRestrictions: dietary,
                    }),
                  )
                }
              />
            )}
          </article>
        ))}
        {households.length > 0 && visible.length === 0 && (
          <p className="form-note">No households match that search/filter.</p>
        )}
      </div>

      {form && (
        <HouseholdForm
          initial={form}
          events={events}
          pending={pending}
          onCancel={() => setForm(null)}
          onSave={(input) => run(() => saveHousehold(input), () => setForm(null))}
        />
      )}
    </div>
  );
}

function RsvpOverride({
  household,
  events,
  pending,
  onSave,
}: {
  household: AdminHousehold;
  events: AdminEvent[];
  pending: boolean;
  onSave: (guestId: string, eventId: string, status: Status, meal: string, dietary: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, { status: Status; meal: string; dietary: string }>>(() => {
    const initial: Record<string, { status: Status; meal: string; dietary: string }> = {};
    for (const g of household.guests) {
      for (const e of events) {
        const rsvp = household.rsvps.find((r) => r.guest_id === g.id && r.event_id === e.id);
        initial[`${g.id}:${e.id}`] = {
          status: guestStatus(household, g.id, e.id),
          meal: rsvp?.meal_choice ?? g.meal_choice ?? "",
          dietary: rsvp?.dietary_restrictions ?? g.dietary_restrictions ?? "",
        };
      }
    }
    return initial;
  });

  if (events.length === 0) {
    return <p className="form-note">Invite this household to an event first (Edit → tick an event), then record RSVPs here.</p>;
  }

  return (
    <div className="guest-rsvp-override">
      <h4>Record RSVP manually (phone / text RSVPs)</h4>
      {household.guests.map((g) => (
        <div className="guest-rsvp-guest" key={g.id}>
          <strong>{g.first_name} {g.last_name}</strong>
          {events.map((e) => {
            const key = `${g.id}:${e.id}`;
            const draft = drafts[key];
            const set = (patch: Partial<typeof draft>) =>
              setDrafts((d) => ({ ...d, [key]: { ...d[key], ...patch } }));
            return (
              <div className="guest-rsvp-row" key={e.id}>
                <span>{e.name}</span>
                <select
                  aria-label={`${g.first_name} ${e.name} status`}
                  value={draft.status}
                  onChange={(ev) => set({ status: ev.target.value as Status })}
                >
                  <option value="pending">Pending</option>
                  <option value="attending">Attending</option>
                  <option value="declined">Declined</option>
                </select>
                <input
                  aria-label={`${g.first_name} meal choice`}
                  placeholder="Meal choice"
                  value={draft.meal}
                  onChange={(ev) => set({ meal: ev.target.value })}
                />
                <input
                  aria-label={`${g.first_name} dietary restrictions`}
                  placeholder="Dietary / allergies"
                  value={draft.dietary}
                  onChange={(ev) => set({ dietary: ev.target.value })}
                />
                <button
                  className="button"
                  type="button"
                  disabled={pending}
                  onClick={() => onSave(g.id, e.id, draft.status, draft.meal, draft.dietary)}
                >
                  Save
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function HouseholdForm({
  initial,
  events,
  pending,
  onCancel,
  onSave,
}: {
  initial: HouseholdInput;
  events: AdminEvent[];
  pending: boolean;
  onCancel: () => void;
  onSave: (input: HouseholdInput) => void;
}) {
  const [form, setForm] = useState<HouseholdInput>(initial);
  const set = (patch: Partial<HouseholdInput>) => setForm((f) => ({ ...f, ...patch }));
  const setGuest = (index: number, patch: Partial<GuestInput>) =>
    setForm((f) => ({
      ...f,
      guests: f.guests.map((g, i) => (i === index ? { ...g, ...patch } : g)),
    }));

  return (
    <div className="guest-modal-backdrop" role="dialog" aria-modal="true" aria-label={form.id ? "Edit household" : "Add household"}>
      <div className="guest-modal">
        <h2>{form.id ? `Edit ${initial.name}` : "Add Household"}</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="hh-name">Household name *</label>
            <input id="hh-name" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Smith Family" />
          </div>
          <div className="field">
            <label htmlFor="hh-code">Invite code (blank = auto-generate)</label>
            <input
              id="hh-code"
              value={form.invite_code}
              onChange={(e) => set({ invite_code: e.target.value.toUpperCase() })}
              placeholder="Auto-generated on save"
            />
          </div>
          <div className="field">
            <label htmlFor="hh-email">Household email</label>
            <input id="hh-email" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="hh-phone">Household phone</label>
            <input id="hh-phone" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          </div>
          <div className="field full">
            <label htmlFor="hh-address">Mailing address</label>
            <textarea id="hh-address" rows={2} value={form.mailing_address} onChange={(e) => set({ mailing_address: e.target.value })} />
          </div>
          <div className="field full">
            <label>Invited to</label>
            <div className="guest-event-checks">
              {events.map((e) => (
                <label className="checkbox-row" key={e.id}>
                  <input
                    type="checkbox"
                    checked={form.event_ids.includes(e.id)}
                    onChange={(ev) =>
                      set({
                        event_ids: ev.target.checked
                          ? [...form.event_ids, e.id]
                          : form.event_ids.filter((id) => id !== e.id),
                      })
                    }
                  />
                  {e.name}
                </label>
              ))}
              {events.length === 0 && <span className="form-note">No events exist yet.</span>}
            </div>
          </div>
          <div className="field">
            <label className="checkbox-row">
              <input type="checkbox" checked={form.room_booked} onChange={(e) => set({ room_booked: e.target.checked })} />
              Room booked
            </label>
          </div>
          <div className="field">
            <label htmlFor="hh-room-notes">Room booking notes</label>
            <input id="hh-room-notes" value={form.room_booking_notes} onChange={(e) => set({ room_booking_notes: e.target.value })} placeholder="e.g. Booked via Funjet, 3 nights" />
          </div>
          <div className="field full">
            <label htmlFor="hh-notes">Private notes (only you two see these)</label>
            <textarea id="hh-notes" rows={2} value={form.private_notes} onChange={(e) => set({ private_notes: e.target.value })} />
          </div>
        </div>

        <h3 className="guest-form-heading">Guests</h3>
        {form.guests.map((g, i) => (
          <div className="guest-form-guest" key={g.id ?? `new-${i}`}>
            <div className="form-grid">
              <div className="field">
                <label>First name *</label>
                <input value={g.first_name} onChange={(e) => setGuest(i, { first_name: e.target.value })} />
              </div>
              <div className="field">
                <label>Last name *</label>
                <input value={g.last_name} onChange={(e) => setGuest(i, { last_name: e.target.value })} />
              </div>
              <div className="field">
                <label>Guest email</label>
                <input type="email" value={g.email} onChange={(e) => setGuest(i, { email: e.target.value })} />
              </div>
              <div className="field">
                <label>Guest phone</label>
                <input value={g.phone} onChange={(e) => setGuest(i, { phone: e.target.value })} />
              </div>
              <div className="field">
                <label>Meal choice</label>
                <input value={g.meal_choice} onChange={(e) => setGuest(i, { meal_choice: e.target.value })} />
              </div>
              <div className="field">
                <label>Dietary restrictions / allergies</label>
                <input value={g.dietary_restrictions} onChange={(e) => setGuest(i, { dietary_restrictions: e.target.value })} />
              </div>
              <label className="checkbox-row">
                <input type="checkbox" checked={g.plus_one_approved} onChange={(e) => setGuest(i, { plus_one_approved: e.target.checked })} />
                Approved to bring a plus-one
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={g.is_plus_one} onChange={(e) => setGuest(i, { is_plus_one: e.target.checked })} />
                This guest is someone&apos;s plus-one
              </label>
            </div>
            {form.guests.length > 1 && (
              <button
                className="button guest-danger"
                type="button"
                onClick={() => {
                  if (!g.id || window.confirm(`Remove ${g.first_name} ${g.last_name} from this household? Their RSVPs will be deleted when you save.`)) {
                    set({ guests: form.guests.filter((_, j) => j !== i) });
                  }
                }}
              >
                Remove guest
              </button>
            )}
          </div>
        ))}
        <button className="button" type="button" onClick={() => set({ guests: [...form.guests, blankGuest()] })}>
          + Add another guest
        </button>

        <div className="hero-actions guest-actions">
          <button className="button primary" type="button" disabled={pending} onClick={() => onSave(form)}>
            {pending ? "Saving…" : form.id ? "Save Changes" : "Add Household"}
          </button>
          <button className="button" type="button" disabled={pending} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
