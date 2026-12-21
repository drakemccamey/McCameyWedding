import { Resend } from "resend";

export const ADMIN_NOTIFICATION_EMAILS = [
  "mccameyxwedding@gmail.com",
  "drakemccamey@gmail.com",
  "amelianderson8@gmail.com",
];

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendAdminNotification(subject: string, lines: string[]) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { sent: false };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://themccameys.com";
  const resend = new Resend(apiKey);
  const result = await resend.emails.send({
    from,
    to: ADMIN_NOTIFICATION_EMAILS,
    replyTo: "mccameyxwedding@gmail.com",
    subject,
    html: `
      <div style="font-family: Georgia, serif; color: #171312; line-height: 1.7;">
        <p style="letter-spacing: .3em; text-transform: uppercase;">Amelia &amp; Drake</p>
        ${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
        <p><a href="${siteUrl}/admin">Open the wedding admin dashboard</a></p>
      </div>
    `,
  });

  return { sent: !result.error };
}

export async function sendRsvpConfirmation(to: string, householdName: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from || !to) return { sent: false };

  const resend = new Resend(apiKey);
  const result = await resend.emails.send({
    from,
    to,
    replyTo: "mccameyxwedding@gmail.com",
    subject: "Your RSVP for Amelia & Drake’s wedding",
    html: `
      <div style="font-family: Georgia, serif; color: #171312; line-height: 1.7;">
        <p style="letter-spacing: .3em; text-transform: uppercase;">Amelia &amp; Drake</p>
        <h1 style="font-weight: 500;">Thank you, ${escapeHtml(householdName)}</h1>
        <p>We received your RSVP for Thursday, December 2, 2027 at Barceló Puerto Vallarta, Mexico.</p>
        <p>You can return to the wedding website to update your response before the RSVP deadline.</p>
        <p>Questions? Reply to this email or write to mccameyxwedding@gmail.com.</p>
      </div>
    `,
  });

  return { sent: !result.error };
}
