// The branded "you're on the waiting list" email. Built with tables and inline
// styles so it looks the same in Gmail, Apple Mail and Outlook.
import { escape } from "./util.ts";

export const WAITLIST_SUBJECT = "You're on the Hatch & Bloom waiting list";

const HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>You're on the Hatch &amp; Bloom waiting list</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=DM+Serif+Text:ital@0;1&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:#f6f1e8;-webkit-text-size-adjust:100%}
@media (max-width:620px){.card{padding:32px 24px !important}.h1{font-size:34px !important}}
</style></head>
<body style="margin:0;padding:0;background:#f6f1e8">
<div style="display:none;max-height:0;overflow:hidden">Thank you for joining. We'll be in touch as soon as a place opens up.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td align="center" style="padding:0 0 24px">
    <img src="https://www.hatchandbloom.co.uk/pwa-192x192.png" width="56" height="56" alt="" style="display:block;border-radius:14px;margin:0 auto 10px">
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f">Hatch &amp; Bloom</div>
  </td></tr>
  <tr><td class="card" style="background:#fffdf9;border-radius:20px;padding:44px 44px 40px;border:1px solid #ece3d6">
    <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#a65d68;margin:0 0 12px">You're on the list</div>
    <h1 class="h1" style="font-family:'DM Serif Text',Georgia,serif;font-weight:400;font-size:40px;line-height:1.1;color:#33291f;margin:0 0 20px">Thank you, <em style="color:#a65d68">{{first_name}}</em></h1>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">Thank you for joining the Hatch &amp; Bloom waiting list. It really means a lot.</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 28px">Our first group of testers is full for now, but your name is on the list. We'll email you as soon as a place opens up, or when the app is ready for everyone.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0e4;border-radius:14px">
      <tr><td style="padding:22px 24px">
        <div style="font-family:'DM Serif Text',Georgia,serif;font-size:20px;color:#33291f;margin:0 0 12px">A calm companion for IVF and IUI</div>
        <table role="presentation" cellpadding="0" cellspacing="0">
          <tr><td valign="top" style="font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#6c7150;font-size:15px;padding:0 10px 8px 0">&#10003;</td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#4a4034;padding:0 0 8px">Medication and injection reminders</td></tr>
          <tr><td valign="top" style="font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#6c7150;font-size:15px;padding:0 10px 8px 0">&#10003;</td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#4a4034;padding:0 0 8px">Appointments and questions for your clinic</td></tr>
          <tr><td valign="top" style="font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#6c7150;font-size:15px;padding:0 10px 0 0">&#10003;</td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#4a4034">Your partner or a supporter can help along the way</td></tr>
        </table>
      </td></tr>
    </table>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:28px 0 20px">In the meantime, follow along on Instagram and Facebook for updates and sneak peeks.</p>
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="background:#4f5536;border-radius:999px"><a href="https://www.instagram.com/hatchandbloomivf" style="display:inline-block;padding:14px 26px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:15px;color:#ffffff;text-decoration:none">Instagram</a></td>
      <td style="width:10px"></td>
      <td style="background:#4f5536;border-radius:999px"><a href="https://www.facebook.com/profile.php?id=61597404604849" style="display:inline-block;padding:14px 26px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:15px;color:#ffffff;text-decoration:none">Facebook</a></td>
    </tr></table>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:28px 0 0">Know someone going through IVF or IUI who might find it helpful? Send them to <a href="https://www.hatchandbloom.co.uk" style="color:#a65d68;font-weight:600">hatchandbloom.co.uk</a> so they can join too.</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:32px 0 0">With love,</p>
    <p style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:4px 0 0">The Hatch &amp; Bloom team</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#8a7c6b">
    You're getting this because you joined the waiting list at <a href="https://www.hatchandbloom.co.uk" style="color:#6c7150">hatchandbloom.co.uk</a>.<br>
    Not you, or changed your mind? Just reply and we'll take you off the list.
    <div style="font-size:8px;line-height:1.4;color:#b3a796;margin-top:14px">HouseOfTheEmpress Ltd &middot; Company no. 17580697<br>Registered in England and Wales<br>9 Tetbury Road, Manchester, M22 1GW</div>
  </td></tr>
</table>
</td></tr></table>
</body></html>
`;

export function waitlistHtml(firstName: string): string {
  return HTML.replace("{{first_name}}", escape(firstName));
}

export function waitlistText(firstName: string): string {
  return [
    `Hi ${firstName},`,
    "",
    "Thank you for joining the Hatch & Bloom waiting list. It really means a lot.",
    "",
    "Our first group of testers is full for now, but your name is on the list. We'll email you as soon as a place opens up, or when the app is ready for everyone.",
    "",
    "Hatch & Bloom is a calm companion for IVF and IUI:",
    "- Medication and injection reminders",
    "- Appointments and questions for your clinic",
    "- Your partner or a supporter can help along the way",
    "",
    "In the meantime, follow along for updates and sneak peeks:",
    "Instagram: https://www.instagram.com/hatchandbloomivf",
    "Facebook: https://www.facebook.com/profile.php?id=61597404604849",
    "",
    "Know someone going through IVF or IUI who might find it helpful? Send them to https://www.hatchandbloom.co.uk so they can join too.",
    "",
    "With love,",
    "The Hatch & Bloom team",
    "",
    "You're getting this because you joined the waiting list at hatchandbloom.co.uk. Not you, or changed your mind? Just reply and we'll take you off the list.",
    "",
    "HouseOfTheEmpress Ltd. Company no. 17580697. Registered in England and Wales. 9 Tetbury Road, Manchester, M22 1GW",
  ].join("\n");
}
