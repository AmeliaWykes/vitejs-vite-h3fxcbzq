// The welcome email, sent automatically a little while after someone creates an account.
// There are two versions: one for the person going through treatment, and one for a partner
// or supporter who has linked with someone (it uses that person's name).
import { escape } from "./util.ts";

export const WELCOME_SUBJECT = "Welcome to Hatch & Bloom";

const SANS = "'DM Sans',Helvetica,Arial,sans-serif";
const SERIF = "'DM Serif Text',Georgia,serif";
const IMG = "https://www.hatchandbloom.co.uk/email/features/";

type Step = { title: string; body: string; where: string };

const STEPS: Step[] = [
  {
    title: "Add your medication",
    body: "Add each medicine once and get a reminder on your phone when every dose is due. Tap Taken straight from the reminder.",
    where: "Medication, then Add",
  },
  {
    title: "Add your next appointment",
    body: "Keep every scan and visit in one place, with suggested questions to ask and one tap to add it to your phone's calendar.",
    where: "Appointments, then Add",
  },
  {
    title: "Link with someone",
    body: "Invite a partner, friend or family member. They only see the parts you choose to share, and can tick off doses and leave you notes.",
    where: "About me, then Sharing",
  },
];

const partnerSteps = (name: string): Step[] => [
  {
    title: "See what's coming up",
    body: `The appointments, medication and updates ${name} shares with you, so you always know what's next.`,
    where: "Home",
  },
  {
    title: "Get reminders too",
    body: `If ${name} shares their medication with you, switch on reminders to get a nudge when doses are due, and help tick them off.`,
    where: "About me, then Reminders",
  },
  {
    title: "Let them know you're there",
    body: `Send a "Thinking of you" with one tap, or leave ${name} a note.`,
    where: "Home",
  },
  {
    title: "A space just for you",
    body: "A forum topic only partners and supporters can post in, to be honest about how you're finding it.",
    where: "Community, then Partners and supporters",
  },
];

function stepHtml(s: Step, n: number, tint: string): string {
  return `<tr><td style="padding:0 0 10px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${tint};border-radius:14px"><tr>
    <td valign="top" width="44" style="padding:16px 0 16px 18px"><div style="width:28px;height:28px;border-radius:14px;background:#fffdf9;font-family:${SERIF};font-size:16px;line-height:28px;text-align:center;color:#a65d68">${n}</div></td>
    <td style="padding:16px 18px 16px 12px">
    <div style="font-family:${SANS};font-weight:600;font-size:16px;line-height:1.4;color:#33291f;margin:0 0 4px">${s.title}</div>
    <div style="font-family:${SANS};font-size:15px;line-height:1.55;color:#5c4f40;margin:0 0 6px">${s.body}</div>
    <div style="font-family:${SANS};font-size:13px;line-height:1.4;color:#a65d68"><span style="font-weight:600">Find it:</span> ${s.where}</div>
    </td></tr></table>
  </td></tr>`;
}

const p = (text: string, margin = "0 0 16px") =>
  `<p style="font-family:${SANS};font-size:16px;line-height:1.6;color:#5c4f40;margin:${margin}">${text}</p>`;

function page(o: { image: string; alt: string; preheader: string; firstName: string; intro: string[]; heading: string; steps: Step[]; tint: string; closing: string }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>Welcome to Hatch &amp; Bloom</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=DM+Serif+Text:ital@0;1&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:#f6f1e8;-webkit-text-size-adjust:100%}
@media (max-width:620px){.card{padding:20px 18px 32px !important}.h1{font-size:34px !important}}
</style></head>
<body style="margin:0;padding:0;background:#f6f1e8">
<div style="display:none;max-height:0;overflow:hidden">${o.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td align="center" style="padding:0 0 24px">
    <img src="https://www.hatchandbloom.co.uk/pwa-192x192.png" width="56" height="56" alt="" style="display:block;border-radius:14px;margin:0 auto 10px">
    <div style="font-family:${SERIF};font-size:22px;color:#33291f">Hatch &amp; Bloom</div>
  </td></tr>
  <tr><td class="card" style="background:#fffdf9;border-radius:20px;padding:24px 44px 40px;border:1px solid #ece3d6">
    <div style="margin:0 0 28px"><img src="${IMG}${o.image}.jpg" width="472" alt="${o.alt}" style="display:block;width:100%;max-width:472px;height:auto;border:0;border-radius:18px"></div>
    <h1 class="h1" style="font-family:${SERIF};font-weight:400;font-size:40px;line-height:1.1;color:#33291f;margin:0 0 20px">Hi <em style="color:#a65d68">${escape(o.firstName)}</em>,</h1>
    ${o.intro.map((t) => p(t)).join("")}
    <h2 style="font-family:${SERIF};font-weight:400;font-size:24px;line-height:1.2;color:#33291f;margin:30px 0 14px">${o.heading}</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${o.steps.map((s, i) => stepHtml(s, i + 1, o.tint)).join("")}</table>
    ${p(o.closing, "18px 0 22px")}
    <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#4f5536;border-radius:999px">
      <a href="https://www.hatchandbloom.co.uk" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-weight:600;font-size:15px;color:#ffffff;text-decoration:none">Open Hatch &amp; Bloom</a>
    </td></tr></table>
    ${p("Any questions, or something not working as you'd expect? Just reply to this email. A real person reads every one.", "28px 0 0")}
    ${p("With love,", "32px 0 0")}
    <p style="font-family:${SERIF};font-size:22px;color:#33291f;margin:4px 0 0">The Hatch &amp; Bloom team</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#8a7c6b">
    You're getting this because you've just created a Hatch &amp; Bloom account.<br>
    Hatch &amp; Bloom is here to help you stay organised. It isn't medical advice: always follow your clinic.
    <div style="font-size:8px;line-height:1.4;color:#b3a796;margin-top:14px">HouseOfTheEmpress Ltd &middot; Company no. 17580697<br>Registered in England and Wales<br>9 Tetbury Road, Manchester, M22 1GW</div>
  </td></tr>
</table>
</td></tr></table>
</body></html>
`;
}

const MAIN_INTRO = [
  "Welcome to Hatch &amp; Bloom. We're so glad you're here.",
  "Treatment comes with a lot to remember. Hatch &amp; Bloom keeps it all in one calm place, so you can spend less time keeping track and more time looking after yourself.",
];
const MAIN_CLOSING = "Take it at your own pace. Use as much or as little as helps, and come back to the rest whenever you're ready.";

const partnerIntro = (name: string) => [
  "Welcome to Hatch &amp; Bloom. We're so glad you're here.",
  `You're linked with ${name}, so you can see the parts of their treatment they've chosen to share with you. Being there makes a real difference.`,
];
const PARTNER_CLOSING = "There's no right way to support someone through this. Just being there counts for a lot.";

/** linkedName: the person a partner or supporter has linked with, or null for everyone else. */
export function welcomeHtml(firstName: string, linkedName: string | null): string {
  if (linkedName) {
    const n = escape(linkedName);
    return page({
      image: "welcome-partner",
      alt: "Welcome. Right there beside them",
      preheader: `A few simple ways to be there for ${n}.`,
      firstName,
      intro: partnerIntro(n),
      heading: "A few places to start",
      steps: partnerSteps(n),
      tint: "#fbf0ea",
      closing: PARTNER_CLOSING,
    });
  }
  return page({
    image: "welcome",
    alt: "Welcome. We're so glad you're here",
    preheader: "Three simple things to start with, and where to find them.",
    firstName,
    intro: MAIN_INTRO,
    heading: "Three things to start with",
    steps: STEPS,
    tint: "#fbf1ef",
    closing: MAIN_CLOSING,
  });
}

export function welcomeText(firstName: string, linkedName: string | null): string {
  const plain = (s: string) => s.replace(/&amp;/g, "&");
  const intro = linkedName ? partnerIntro(linkedName) : MAIN_INTRO;
  const steps = linkedName ? partnerSteps(linkedName) : STEPS;
  const lines = [`Hi ${firstName},`, "", ...intro.map(plain).flatMap((t) => [t, ""])];
  lines.push(linkedName ? "A FEW PLACES TO START" : "THREE THINGS TO START WITH");
  steps.forEach((s, i) => lines.push("", `${i + 1}. ${s.title}`, s.body, `Find it: ${s.where}`));
  lines.push(
    "",
    linkedName ? PARTNER_CLOSING : MAIN_CLOSING,
    "",
    "Open Hatch & Bloom: www.hatchandbloom.co.uk",
    "",
    "Any questions, or something not working as you'd expect? Just reply to this email. A real person reads every one.",
    "",
    "With love,",
    "The Hatch & Bloom team",
    "",
    "You're getting this because you've just created a Hatch & Bloom account.",
    "Hatch & Bloom is here to help you stay organised. It isn't medical advice: always follow your clinic.",
    "HouseOfTheEmpress Ltd. Company no. 17580697. Registered in England and Wales. 9 Tetbury Road, Manchester, M22 1GW",
  );
  return lines.join("\n");
}
