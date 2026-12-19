import type { ImportRow } from "@/lib/guest-admin-types";

export const CSV_COLUMNS = [
  "household_name",
  "invite_code",
  "household_email",
  "household_phone",
  "mailing_address",
  "first_name",
  "last_name",
  "guest_email",
  "guest_phone",
  "is_plus_one",
  "plus_one_approved",
  "meal_choice",
  "dietary_restrictions",
  "events",
  "room_booked",
  "private_notes",
] as const;

export const CSV_TEMPLATE = [
  CSV_COLUMNS.join(","),
  '"Smith Family",,"smith@example.com","555-0100","123 Main St, Hico, TX","John","Smith",,,no,yes,,,"Wedding Ceremony;Reception",no,',
  '"Smith Family",,"smith@example.com","555-0100","123 Main St, Hico, TX","Jane","Smith",,,no,no,,,,no,',
].join("\n");

/** Minimal RFC-4180-style CSV parser: quoted fields, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  row.push(field);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  return rows;
}

function truthy(value: string): boolean {
  return ["yes", "y", "true", "1", "x"].includes(value.trim().toLowerCase());
}

export type ParsedImport = {
  rows: ImportRow[];
  errors: string[];
  householdCount: number;
};

export function parseImportCsv(text: string): ParsedImport {
  const table = parseCsv(text);
  const errors: string[] = [];
  if (table.length < 2) {
    return { rows: [], errors: ["Add a header row plus at least one guest row."], householdCount: 0 };
  }
  const header = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const idx = (name: string) => header.indexOf(name);
  for (const required of ["household_name", "first_name", "last_name"]) {
    if (idx(required) === -1) errors.push(`Missing required column: ${required}`);
  }
  if (errors.length) return { rows: [], errors, householdCount: 0 };

  const get = (cells: string[], name: string) => {
    const i = idx(name);
    return i === -1 ? "" : (cells[i] ?? "").trim();
  };

  const rows: ImportRow[] = [];
  table.slice(1).forEach((cells, n) => {
    const line = n + 2;
    const household_name = get(cells, "household_name");
    const first_name = get(cells, "first_name");
    const last_name = get(cells, "last_name");
    if (!household_name || !first_name || !last_name) {
      errors.push(`Line ${line}: household_name, first_name and last_name are required — row skipped.`);
      return;
    }
    rows.push({
      household_name,
      invite_code: get(cells, "invite_code").toUpperCase(),
      household_email: get(cells, "household_email"),
      household_phone: get(cells, "household_phone"),
      mailing_address: get(cells, "mailing_address"),
      first_name,
      last_name,
      guest_email: get(cells, "guest_email"),
      guest_phone: get(cells, "guest_phone"),
      is_plus_one: truthy(get(cells, "is_plus_one")),
      plus_one_approved: truthy(get(cells, "plus_one_approved")),
      meal_choice: get(cells, "meal_choice"),
      dietary_restrictions: get(cells, "dietary_restrictions"),
      events: get(cells, "events"),
      room_booked: truthy(get(cells, "room_booked")),
      private_notes: get(cells, "private_notes"),
    });
  });

  const householdCount = new Set(
    rows.map((r) => (r.invite_code || r.household_name.toLowerCase())),
  ).size;
  return { rows, errors, householdCount };
}

export function csvEscape(value: string | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = typeof value === "boolean" ? (value ? "yes" : "no") : value;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | boolean | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvEscape).join(",")).join("\r\n") + "\r\n";
}
