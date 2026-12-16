// The "things you might have missed" email for people who already have an account.
import { escape } from "./util.ts";

export const FEATURES_SUBJECT = "A few things in Hatch & Bloom you might have missed";

const SANS = "'DM Sans',Helvetica,Arial,sans-serif";
const SERIF = "'DM Serif Text',Georgia,serif";

type Item = { title: string; body: string; where: string };
type Group = { heading: string; image: string; tint: string; items: Item[] };

const IMG = "https://www.hatchandbloom.co.uk/email/features/";

const GROUPS: Group[] = [
  {
    heading: "Your medication",
    image: "medication",
    tint: "#f4f5ee",
    items: [
      {
        title: "Reminders on your phone",
        body: "Get a nudge when each dose is due, and tap Taken straight from the reminder.",
        where: "About me, then Reminders",
      },
      {
        title: "A step-by-step injection helper",
        body: "Calm, simple steps for each injection, with your clinic's video and leaflet to hand, and a note of where you injected last time.",
        where: "Medication, on any injection",
      },
      {
        title: "Check your delivery",
        body: "Check a home delivery against your prescription the day it arrives, and keep photos of your medication.",
        where: "Medication, near the bottom",
      },
    ],
  },
  {
    heading: "Your appointments",
    image: "appointments",
    tint: "#faf5ee",
    items: [
      {
        title: "Questions to ask",
        body: "Suggested questions for each type of appointment, plus space to add your own.",
        where: "Appointments, on any appointment",
      },
      {
        title: "Add it to your phone's calendar",
        body: "Save any appointment to your phone's calendar in one tap, with a time to leave by.",
        where: "Appointments, on any appointment",
      },
      {
        title: "A one-page treatment summary",
        body: "Your key details on one page, ready to show a doctor or nurse.",
        where: "About me, then Summary",
      },
      {
        title: "Asking for time off",
        body: "Plan the days you'll need off and write a message to your manager.",
        where: "Appointments, then Ask for time off work",
      },
    ],
  },
  {
    heading: "Doing it together",
    image: "together",
    tint: "#fbf1ef",
    items: [
      {
        title: "Link with your partner or supporter",
        body: "They see what you choose to share, get their own reminders, and can tick off doses for you.",
        where: "About me, then Sharing",
      },
      {
        title: "Thinking of you",
        body: "One tap to let each other know you're thinking of them, and a way to say what you need today.",
        where: "Home, once you're linked",
      },
    ],
  },
  {
    heading: "Community and food",
    image: "community",
    tint: "#fbf0ea",
    items: [
      {
        title: "A community forum",
        body: "Ask questions, share how you're feeling and support others going through treatment. Only your nickname is shown.",
        where: "Community",
      },
      {
        title: "Recipes",
        body: "Nourishing and comforting recipes, from breakfasts to smoothies, with air fryer and soup maker ways. Tap Start cooking for simple, step-by-step instructions.",
        where: "Community, then Recipes",
      },
      {
        title: "Meal planner and shopping list",
        body: "Plan your week's meals together, and get a shopping list sorted by aisle.",
        where: "Community, then Meal planner",
      },
    ],
  },
  {
    heading: "Looking after you",
    image: "calm",
    tint: "#f4f5ee",
    items: [
      {
        title: "A calm corner",
        body: "A two-minute breathing exercise and a gentle writing prompt for the harder days.",
        where: "Home, under A little space for you",
      },
      {
        title: "Night mode and a lock",
        body: "Softer colours for late-night doses, and a PIN so only you can open the app.",
        where: "About me, then Account",
      },
    ],
  },
];

function itemHtml(i: Item, tint: string): string {
  return `<tr><td style="padding:0 0 10px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${tint};border-radius:14px"><tr><td style="padding:16px 18px">
    <div style="font-family:${SANS};font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 4px">${i.title}</div>
    <div style="font-family:${SANS};font-size:15px;line-height:1.55;color:#5c4f40;margin:0 0 6px">${i.body}</div>
    <div style="font-family:${SANS};font-size:13px;line-height:1.4;color:#a65d68"><span style="font-weight:600">Find it:</span> ${i.where}</div>
    </td></tr></table>
  </td></tr>`;
}

const picture = (name: string, alt: string) =>
  `<img src="${IMG}${name}.jpg" width="472" alt="${alt}" style="display:block;width:100%;max-width:472px;height:auto;border:0;border-radius:18px">`;

function groupHtml(g: Group): string {
  return `<div style="margin:34px 0 14px">${picture(g.image, g.heading)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${g.items.map((i) => itemHtml(i, g.tint)).join("")}</table>`;
}

const HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>A few things in Hatch &amp; Bloom you might have missed</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=DM+Serif+Text:ital@0;1&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:#f6f1e8;-webkit-text-size-adjust:100%}
@media (max-width:620px){.card{padding:20px 18px 32px !important}.h1{font-size:34px !important}}
</style></head>
<body style="margin:0;padding:0;background:#f6f1e8">
<div style="display:none;max-height:0;overflow:hidden">Reminders, questions for your clinic, recipes, a calm corner and more, and where to find them.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td align="center" style="padding:0 0 24px">
    <img src="https://www.hatchandbloom.co.uk/pwa-192x192.png" width="56" height="56" alt="" style="display:block;border-radius:14px;margin:0 auto 10px">
    <div style="font-family:${SERIF};font-size:22px;color:#33291f">Hatch &amp; Bloom</div>
  </td></tr>
  <tr><td class="card" style="background:#fffdf9;border-radius:20px;padding:24px 44px 40px;border:1px solid #ece3d6">
    <div style="margin:0 0 28px">${picture("hero", "Did you know? A few things you might have missed")}</div>
    <h1 class="h1" style="font-family:${SERIF};font-weight:400;font-size:40px;line-height:1.1;color:#33291f;margin:0 0 20px">Hi <em style="color:#a65d68">{{first_name}}</em>,</h1>
    <p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 16px">Thank you for being one of the first to use Hatch &amp; Bloom. It means so much to us.</p>
    <p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:0 0 4px">There's quite a lot tucked away in the app, so we've put together a few things you might not have found yet, and where to find them. Use as much or as little as helps.</p>
    ${GROUPS.map(groupHtml).join("")}
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px 0 0"><tr><td style="background:#4f5536;border-radius:999px">
      <a href="https://www.hatchandbloom.co.uk" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-weight:600;font-size:15px;color:#ffffff;text-decoration:none">Open Hatch &amp; Bloom</a>
    </td></tr></table>
    <p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:28px 0 0">We'd love to hear what you think, what's helping and what isn't. Just reply to this email, or use <strong>Send feedback</strong> in About me, then Account.</p>
    <p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:32px 0 0">With love,</p>
    <p style="font-family:${SERIF};font-size:22px;color:#33291f;margin:4px 0 0">The Hatch &amp; Bloom team</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#8a7c6b">
    You're getting this because you have a Hatch &amp; Bloom account.<br>
    Rather not get emails like this? Just reply and let us know.
    <div style="font-size:8px;line-height:1.4;color:#b3a796;margin-top:14px">HouseOfTheEmpress Ltd &middot; Company no. 17580697<br>Registered in England and Wales<br>9 Tetbury Road, Manchester, M22 1GW</div>
  </td></tr>
</table>
</td></tr></table>
</body></html>
`;

export function featuresHtml(firstName: string): string {
  return HTML.replace("{{first_name}}", escape(firstName));
}

export function featuresText(firstName: string): string {
  const lines = [
    `Hi ${firstName},`,
    "",
    "Thank you for being one of the first to use Hatch & Bloom. It means so much to us.",
    "",
    "There's quite a lot tucked away in the app, so we've put together a few things you might not have found yet, and where to find them. Use as much or as little as helps.",
  ];
  for (const g of GROUPS) {
    lines.push("", g.heading.toUpperCase());
    for (const i of g.items) lines.push("", i.title, i.body, `Find it: ${i.where}`);
  }
  lines.push(
    "",
    "Open Hatch & Bloom: www.hatchandbloom.co.uk",
    "",
    "We'd love to hear what you think, what's helping and what isn't. Just reply to this email, or use Send feedback in About me, then Account.",
    "",
    "With love,",
    "The Hatch & Bloom team",
    "",
    "You're getting this because you have a Hatch & Bloom account. Rather not get emails like this? Just reply and let us know.",
    "HouseOfTheEmpress Ltd. Company no. 17580697. Registered in England and Wales. 9 Tetbury Road, Manchester, M22 1GW",
  );
  return lines.join("\n");
}
