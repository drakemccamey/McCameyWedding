import { Resend } from "resend";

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
        <h1 style="font-weight: 500;">Thank you, ${householdName}</h1>
        <p>We received your RSVP for Thursday, December 2, 2027 at Barceló Puerto Vallarta, Mexico.</p>
        <p>You can return to the wedding website to update your response before the RSVP deadline.</p>
        <p>Questions? Reply to this email or write to mccameyxwedding@gmail.com.</p>
      </div>
    `,
  });

  return { sent: !result.error };
}
