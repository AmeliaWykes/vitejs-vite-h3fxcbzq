// The branded tester invitation email, with the tester code and joining steps.
import { escape } from "./util.ts";

export const TESTER_CODE = "BLOOM2027";
export const INVITE_SUBJECT = "Your invitation to test Hatch & Bloom";

const HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>Your invitation to test Hatch &amp; Bloom</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=DM+Serif+Text:ital@0;1&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:#f6f1e8;-webkit-text-size-adjust:100%}
@media (max-width:620px){.card{padding:32px 24px !important}.h1{font-size:34px !important}}
</style></head>
<body style="margin:0;padding:0;background:#f6f1e8">
<div style="display:none;max-height:0;overflow:hidden">Your tester code and everything you need to get started.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td align="center" style="padding:0 0 24px">
    <img src="https://www.hatchandbloom.co.uk/pwa-192x192.png" width="56" height="56" alt="" style="display:block;border-radius:14px;margin:0 auto 10px">
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f">Hatch &amp; Bloom</div>
  </td></tr>
  <tr><td class="card" style="background:#fffdf9;border-radius:20px;padding:44px 44px 40px;border:1px solid #ece3d6">
    <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#a65d68;margin:0 0 12px">You're invited</div>
    <h1 class="h1" style="font-family:'DM Serif Text',Georgia,serif;font-weight:400;font-size:40px;line-height:1.1;color:#33291f;margin:0 0 20px">Welcome, <em style="color:#a65d68">{{first_name}}</em></h1>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">Thank you for offering to help test Hatch &amp; Bloom. I'm delighted to invite you to join our first group of testers.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0e4;border-radius:14px;margin:12px 0 0">
      <tr><td align="center" style="padding:22px 20px">
        <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#6c7150;margin:0 0 6px">Your tester code</div>
        <div style="font-family:'DM Serif Text',Georgia,serif;font-size:34px;letter-spacing:3px;color:#33291f">{{code}}</div>
        <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:13px;color:#7a6c5c;margin-top:6px">Please keep this to yourself for now.</div>
      </td></tr>
    </table>
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:32px 0 12px">How to join</div>
    <table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">1</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Open <a href="https://www.hatchandbloom.co.uk" style="color:#4f5536;font-weight:600">hatchandbloom.co.uk</a> on your phone.</td></tr><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">2</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Tap <strong>Tester log in</strong>, then <strong>Create account</strong>.</td></tr><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">3</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Enter your details and your tester code.</td></tr></table>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 0"><tr><td style="background:#4f5536;border-radius:999px">
      <a href="https://www.hatchandbloom.co.uk" style="display:inline-block;padding:14px 28px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:15px;color:#ffffff;text-decoration:none">Open Hatch &amp; Bloom</a>
    </td></tr></table>
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:32px 0 12px">Add it to your home screen</div>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">Once it's on your home screen, Hatch &amp; Bloom opens like a normal app. There's nothing to download from an app store.</p>
    <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#6c7150;margin:18px 0 10px">On iPhone</div>
    <table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">1</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Open the website in <strong>Safari</strong> (it won't work from Chrome or the Facebook app).</td></tr><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">2</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Tap the <strong>Share</strong> button (the square with an arrow) at the bottom.</td></tr><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">3</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Scroll down, tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</td></tr></table>
    <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#6c7150;margin:18px 0 10px">On Android</div>
    <table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">1</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Open the website in <strong>Chrome</strong>.</td></tr><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">2</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Tap the three dots at the top right.</td></tr><tr><td valign="top" style="padding:0 12px 10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#eef0e4;color:#4f5536;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:13px;line-height:26px;text-align:center">3</div></td><td style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#4a4034;padding:2px 0 10px">Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</td></tr></table>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:8px 0 0">Then open Hatch &amp; Bloom from your home screen and turn on reminders in <strong>Account</strong>.</p>
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:32px 0 12px">Bringing someone along</div>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">You can invite a partner or supporter from inside the app. They won't need a tester code.</p>
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:32px 0 12px">Sharing your thoughts</div>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">Your feedback will shape the app. Tap <strong>Send feedback</strong> in Account at any time to tell us what works, what doesn't and what you'd like to see.</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0">If you have any questions or get stuck, just reply to this email and I'll be happy to help.</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:32px 0 0">With love,</p>
    <p style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:4px 0 0">Amelia</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;color:#8a7c6b;margin:2px 0 0">Founder, Hatch &amp; Bloom</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#8a7c6b">
    You're getting this because you asked to test Hatch &amp; Bloom at <a href="https://www.hatchandbloom.co.uk" style="color:#6c7150">hatchandbloom.co.uk</a>.<br>
    Not you, or changed your mind? Just reply and we'll remove your details.
    <div style="font-size:10px;line-height:1.5;color:#a89b8a;margin-top:14px">HouseOfTheEmpress Ltd &middot; Company no. 17580697<br>Registered in England and Wales<br>9 Tetbury Road, Manchester, M22 1GW</div>
  </td></tr>
</table>
</td></tr></table>
</body></html>
`;

export function inviteHtml(firstName: string): string {
  return HTML.replace("{{first_name}}", escape(firstName)).replace("{{code}}", TESTER_CODE);
}

export function inviteText(firstName: string): string {
  return [
    `Hi ${firstName},`,
    "",
    "Thank you for offering to help test Hatch & Bloom. I'm delighted to invite you to join our first group of testers.",
    "",
    `Your tester code: ${TESTER_CODE}`,
    "Please keep this code to yourself for now.",
    "",
    "HOW TO JOIN",
    "1. Open www.hatchandbloom.co.uk on your phone.",
    "2. Tap \"Tester log in\", then \"Create account\".",
    "3. Enter your details and your tester code.",
    "",
    "ADD IT TO YOUR HOME SCREEN",
    "Once it's on your home screen, Hatch & Bloom opens like a normal app. There's nothing to download from an app store.",
    "",
    "On iPhone:",
    "1. Open the website in Safari (it won't work from Chrome or the Facebook app).",
    "2. Tap the Share button (the square with an arrow) at the bottom.",
    "3. Scroll down, tap \"Add to Home Screen\", then \"Add\".",
    "",
    "On Android:",
    "1. Open the website in Chrome.",
    "2. Tap the three dots at the top right.",
    "3. Tap \"Add to Home screen\" or \"Install app\".",
    "",
    "Then open Hatch & Bloom from your home screen and turn on reminders in Account.",
    "",
    "BRINGING SOMEONE ALONG",
    "You can invite a partner or supporter from inside the app. They won't need a tester code.",
    "",
    "SHARING YOUR THOUGHTS",
    "Tap \"Send feedback\" in Account at any time to tell us what works, what doesn't and what you'd like to see.",
    "",
    "If you have any questions or get stuck, just reply to this email and I'll be happy to help.",
    "",
    "With love,",
    "Amelia",
    "Founder, Hatch & Bloom",
    "",
    "HouseOfTheEmpress Ltd. Company no. 17580697. Registered in England and Wales. 9 Tetbury Road, Manchester, M22 1GW",
  ].join("\n");
}
