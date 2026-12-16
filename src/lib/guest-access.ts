export async function guestAccessToken(password: string) {
  const bytes = new TextEncoder().encode(`amelia-drake:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
