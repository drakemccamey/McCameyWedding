export type AdminEvent = { id: string; name: string };

export type AdminGuest = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  is_plus_one: boolean;
  plus_one_approved: boolean;
  meal_choice: string | null;
  dietary_restrictions: string | null;
  private_notes: string | null;
  sort_order: number;
};

export type AdminRsvp = {
  guest_id: string;
  event_id: string;
  attending: boolean;
  meal_choice: string | null;
  dietary_restrictions: string | null;
};

export type AdminHousehold = {
  id: string;
  name: string;
  invite_code: string;
  email: string | null;
  phone: string | null;
  mailing_address: string | null;
  room_booked: boolean;
  room_booking_notes: string | null;
  private_notes: string | null;
  rsvp_submitted_at: string | null;
  guests: AdminGuest[];
  event_ids: string[];
  rsvps: AdminRsvp[];
};

export type GuestInput = {
  id?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  is_plus_one: boolean;
  plus_one_approved: boolean;
  meal_choice: string;
  dietary_restrictions: string;
  private_notes: string;
};

export type HouseholdInput = {
  id?: string;
  name: string;
  invite_code: string;
  email: string;
  phone: string;
  mailing_address: string;
  room_booked: boolean;
  room_booking_notes: string;
  private_notes: string;
  event_ids: string[];
  guests: GuestInput[];
};

export type ImportRow = {
  household_name: string;
  invite_code: string;
  household_email: string;
  household_phone: string;
  mailing_address: string;
  first_name: string;
  last_name: string;
  guest_email: string;
  guest_phone: string;
  is_plus_one: boolean;
  plus_one_approved: boolean;
  meal_choice: string;
  dietary_restrictions: string;
  events: string;
  room_booked: boolean;
  private_notes: string;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string };
