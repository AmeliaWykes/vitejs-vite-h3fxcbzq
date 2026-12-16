// The branded follow-up for invited testers who haven't made an account yet.
import { escape } from "./util.ts";
import { TESTER_CODE } from "./invite.ts";

export const REMINDER_SUBJECT = "A quick reminder about your Hatch & Bloom invitation";

const HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>A quick reminder about your Hatch &amp; Bloom invitation</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=DM+Serif+Text:ital@0;1&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:#f6f1e8;-webkit-text-size-adjust:100%}
@media (max-width:620px){.card{padding:32px 24px !important}.h1{font-size:34px !important}}
</style></head>
<body style="margin:0;padding:0;background:#f6f1e8">
<div style="display:none;max-height:0;overflow:hidden">What Hatch &amp; Bloom can do for you, and your tester code in case our invitation went astray.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td align="center" style="padding:0 0 24px">
    <img src="https://www.hatchandbloom.co.uk/pwa-192x192.png" width="56" height="56" alt="" style="display:block;border-radius:14px;margin:0 auto 10px">
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f">Hatch &amp; Bloom</div>
  </td></tr>
  <tr><td class="card" style="background:#fffdf9;border-radius:20px;padding:44px 44px 40px;border:1px solid #ece3d6">
    <img src="https://www.hatchandbloom.co.uk/email/features/reminder.jpg" width="472" alt="Still here, whenever you're ready" style="display:block;width:100%;max-width:472px;height:auto;border:0;border-radius:18px;margin:0 0 28px">
    <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#a65d68;margin:0 0 12px">Just checking in</div>
    <h1 class="h1" style="font-family:'DM Serif Text',Georgia,serif;font-weight:400;font-size:40px;line-height:1.1;color:#33291f;margin:0 0 20px">Hi again, <em style="color:#a65d68">{{first_name}}</em></h1>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">We wanted to check that our invitation reached you, as emails like this sometimes end up in junk or promotions.</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">There's no pressure at all, and we know there's a lot going on during treatment. If you'd still like to try Hatch &amp; Bloom, here's a little more about it and everything you need to join.</p>
    <div style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:30px 0 6px">What Hatch &amp; Bloom does</div>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 14px">A gentle companion for IVF and IUI that keeps everything in one place, so you have one less thing to hold in your head.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3e8;border-radius:14px"><tr>
      <td width="30" valign="top" style="padding:20px 0 14px 18px"><div style="width:10px;height:10px;border-radius:5px;background:#7d815d"></div></td>
      <td valign="top" style="padding:14px 18px 14px 12px"><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 3px">Your medication</div><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c4f40">Every dose in one place, with reminders on your phone and a calm step-by-step helper for injections.</div></td>
    </tr></table></td></tr><tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f1e6;border-radius:14px"><tr>
      <td width="30" valign="top" style="padding:20px 0 14px 18px"><div style="width:10px;height:10px;border-radius:5px;background:#b58a5c"></div></td>
      <td valign="top" style="padding:14px 18px 14px 12px"><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 3px">Your appointments</div><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c4f40">Dates, times and questions to ask, saved to your phone's calendar in one tap.</div></td>
    </tr></table></td></tr><tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8ecea;border-radius:14px"><tr>
      <td width="30" valign="top" style="padding:20px 0 14px 18px"><div style="width:10px;height:10px;border-radius:5px;background:#a65d68"></div></td>
      <td valign="top" style="padding:14px 18px 14px 12px"><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 3px">Doing it together</div><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c4f40">Link with a partner or supporter so they can see what you choose to share and get their own reminders.</div></td>
    </tr></table></td></tr><tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8ede6;border-radius:14px"><tr>
      <td width="30" valign="top" style="padding:20px 0 14px 18px"><div style="width:10px;height:10px;border-radius:5px;background:#c07a5f"></div></td>
      <td valign="top" style="padding:14px 18px 14px 12px"><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 3px">Community and food</div><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c4f40">A friendly forum where only your nickname is shown, plus nourishing recipes and a meal planner.</div></td>
    </tr></table></td></tr><tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3e8;border-radius:14px"><tr>
      <td width="30" valign="top" style="padding:20px 0 14px 18px"><div style="width:10px;height:10px;border-radius:5px;background:#7d815d"></div></td>
      <td valign="top" style="padding:14px 18px 14px 12px"><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 3px">Looking after you</div><div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c4f40">A calm corner for the harder days, night mode for late doses, and a PIN lock so it stays private.</div></td>
    </tr></table></td></tr></table>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55;color:#7a6c5c;margin:6px 0 24px">It's free for everyone testing it, and it works whether you're going through treatment with a partner, on your own, or supporting someone you love.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0e4;border-radius:14px;margin:0">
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
        <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:16px 0 0">If you have any questions or get stuck, just reply to this email and we'll be happy to help.</p>
    <p style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#5c4f40;margin:32px 0 0">With love,</p>
    <p style="font-family:'DM Serif Text',Georgia,serif;font-size:22px;color:#33291f;margin:4px 0 0">The Hatch &amp; Bloom team</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#8a7c6b">
    You're getting this because you asked to test Hatch &amp; Bloom at <a href="https://www.hatchandbloom.co.uk" style="color:#6c7150">hatchandbloom.co.uk</a>.<br>
    Not you, or changed your mind? Just reply and we'll remove your details.
    <div style="font-size:8px;line-height:1.4;color:#b3a796;margin-top:14px">HouseOfTheEmpress Ltd &middot; Company no. 17580697<br>Registered in England and Wales<br>9 Tetbury Road, Manchester, M22 1GW</div>
  </td></tr>
</table>
</td></tr></table>
</body></html>
`;

export function reminderHtml(firstName: string): string {
  return HTML.replace("{{first_name}}", escape(firstName)).replace("{{code}}", TESTER_CODE);
}

export function reminderText(firstName: string): string {
  return [
    `Hi ${firstName},`,
    "",
    "We wanted to check that our invitation reached you, as emails like this sometimes end up in junk or promotions.",
    "",
    "There's no pressure at all, and we know there's a lot going on during treatment. If you'd still like to try Hatch & Bloom, here's a little more about it and everything you need to join.",
    "",
    "WHAT HATCH & BLOOM DOES",
    "A gentle companion for IVF and IUI that keeps everything in one place, so you have one less thing to hold in your head.",
    "- Your medication: Every dose in one place, with reminders on your phone and a calm step-by-step helper for injections.",
    "- Your appointments: Dates, times and questions to ask, saved to your phone's calendar in one tap.",
    "- Doing it together: Link with a partner or supporter so they can see what you choose to share and get their own reminders.",
    "- Community and food: A friendly forum where only your nickname is shown, plus nourishing recipes and a meal planner.",
    "- Looking after you: A calm corner for the harder days, night mode for late doses, and a PIN lock so it stays private.",
    "",
    "It's free for everyone testing it, and it works whether you're going through treatment with a partner, on your own, or supporting someone you love.",
    "",
    `Your tester code: ${TESTER_CODE}`,
    "",
    "HOW TO JOIN",
    "1. Open www.hatchandbloom.co.uk on your phone.",
    "2. Tap \"Tester log in\", then \"Create account\".",
    "3. Enter your details and your tester code.",
    "",
    "ADD IT TO YOUR HOME SCREEN",
    "On iPhone: open the website in Safari, tap Share, then \"Add to Home Screen\".",
    "On Android: open the website in Chrome, tap the three dots, then \"Add to Home screen\" or \"Install app\".",
    "",
    "Then open Hatch & Bloom from your home screen and turn on reminders in Account.",
    "",
    "If you have any questions or get stuck, just reply to this email and we'll be happy to help.",
    "",
    "With love,",
    "The Hatch & Bloom team",
    "",
    "HouseOfTheEmpress Ltd. Company no. 17580697. Registered in England and Wales. 9 Tetbury Road, Manchester, M22 1GW",
  ].join("\n");
}
