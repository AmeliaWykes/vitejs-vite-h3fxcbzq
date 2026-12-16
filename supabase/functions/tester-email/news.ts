// News and tips emails, written in the app by a moderator and sent only to people who said yes.
// Each one is personalised ("Hi Emily,") and ends with a one-tap unsubscribe link.
import { escape } from "./util.ts";

const SANS = "'DM Sans',Helvetica,Arial,sans-serif";
const SERIF = "'DM Serif Text',Georgia,serif";
const IMG = "https://www.hatchandbloom.co.uk/email/features/";
export const PICTURES = ["hero", "medication", "appointments", "together", "community", "calm", "welcome", "welcome-partner"];

export type News = {
  subject: string;
  picture: string | null;
  body: string;
  button_label: string | null;
  button_url: string | null;
};

const paragraphs = (body: string) =>
  body
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Text inside a paragraph: escaped, with single line breaks kept and **bold** allowed. */
const inline = (p: string) => escape(p).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");

export function newsHtml(n: News, firstName: string, unsubscribeUrl: string): string {
  const picture = n.picture && PICTURES.includes(n.picture)
    ? `<div style="margin:0 0 28px"><img src="${IMG}${n.picture}.jpg" width="472" alt="" style="display:block;width:100%;max-width:472px;height:auto;border:0;border-radius:18px"></div>`
    : "";
  const button = n.button_label && n.button_url
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:12px 0 0"><tr><td style="background:#4f5536;border-radius:999px">
      <a href="${escape(n.button_url)}" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-weight:600;font-size:15px;color:#ffffff;text-decoration:none">${escape(n.button_label)}</a>
    </td></tr></table>`
    : "";
  const preheader = escape(paragraphs(n.body)[0]?.replace(/\*\*/g, "").slice(0, 120) ?? "");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${escape(n.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=DM+Serif+Text:ital@0;1&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:#f6f1e8;-webkit-text-size-adjust:100%}
@media (max-width:620px){.card{padding:20px 18px 32px !important}.h1{font-size:34px !important}}
</style></head>
<body style="margin:0;padding:0;background:#f6f1e8">
<div style="display:none;max-height:0;overflow:hidden">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td align="center" style="padding:0 0 24px">
    <img src="https://www.hatchandbloom.co.uk/pwa-192x192.png" width="56" height="56" alt="" style="display:block;border-radius:14px;margin:0 auto 10px">
    <div style="font-family:${SERIF};font-size:22px;color:#33291f">Hatch &amp; Bloom</div>
  </td></tr>
  <tr><td class="card" style="background:#fffdf9;border-radius:20px;padding:${picture ? "24px" : "36px"} 44px 40px;border:1px solid #ece3d6">
    ${picture}
    <h1 class="h1" style="font-family:${SERIF};font-weight:400;font-size:40px;line-height:1.1;color:#33291f;margin:0 0 20px">Hi <em style="color:#a65d68">${escape(firstName)}</em>,</h1>
    ${paragraphs(n.body).map((p) => `<p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">${inline(p)}</p>`).join("")}
    ${button}
    <p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:32px 0 0">With love,</p>
    <p style="font-family:${SERIF};font-size:22px;color:#33291f;margin:4px 0 0">The Hatch &amp; Bloom team</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#8a7c6b">
    You're getting this because you asked for news and tips from Hatch &amp; Bloom.<br>
    <a href="${escape(unsubscribeUrl)}" style="color:#8a7c6b;text-decoration:underline">Unsubscribe</a> at any time, with one tap.
    <div style="font-size:8px;line-height:1.4;color:#b3a796;margin-top:14px">HouseOfTheEmpress Ltd &middot; Company no. 17580697<br>Registered in England and Wales<br>9 Tetbury Road, Manchester, M22 1GW</div>
  </td></tr>
</table>
</td></tr></table>
</body></html>
`;
}

export function newsText(n: News, firstName: string, unsubscribeUrl: string): string {
  const lines = [`Hi ${firstName},`, ""];
  for (const p of paragraphs(n.body)) lines.push(p.replace(/\*\*/g, ""), "");
  if (n.button_label && n.button_url) lines.push(`${n.button_label}: ${n.button_url}`, "");
  lines.push(
    "With love,",
    "The Hatch & Bloom team",
    "",
    "You're getting this because you asked for news and tips from Hatch & Bloom.",
    `Unsubscribe: ${unsubscribeUrl}`,
    "HouseOfTheEmpress Ltd. Company no. 17580697. Registered in England and Wales. 9 Tetbury Road, Manchester, M22 1GW",
  );
  return lines.join("\n");
}
