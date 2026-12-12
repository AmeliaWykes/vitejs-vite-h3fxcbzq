/**
 * Support circle: the people you keep in the loop, and the updates you've sent
 * them by WhatsApp or text. It all stays on this phone (not an "ivf-" key, so it
 * never syncs) and nothing is ever sent without you tapping Send.
 */
export const CIRCLE_KEY = "support-circle";
export const CIRCLE_EVENT = "support-circle-updated";

export interface CirclePerson {
  id: string;
  name: string;
}
export interface CircleUpdate {
  id: string;
  text: string;
  to: string[]; // person ids
  at: string;
}
interface CircleData {
  v: 1;
  people: CirclePerson[];
  updates: CircleUpdate[];
}

export const STARTERS: { group: string; items: string[] }[] = [
  {
    group: "News",
    items: [
      "We've had our first appointment at the clinic.",
      "We're waiting to hear when we can start.",
      "We're starting treatment this week.",
      "Injections have started. So far, so good.",
      "Lots of scans and clinic trips this week.",
      "Egg collection is booked. We'll keep you posted.",
      "Egg collection went well today and I'm resting now.",
      "We're waiting for updates from the embryologist.",
      "Transfer is booked.",
      "Transfer is done, so now we wait.",
      "We're in the two-week wait.",
      "Treatment is paused for now. We'll share more when we're ready.",
      "We're taking a break from treatment for a while.",
      "It's been a tough week, so we're taking some time for ourselves.",
      "No news yet, but thank you for thinking of us.",
    ],
  },
  {
    group: "What would help",
    items: [
      "A message saying you're thinking of us would mean a lot. No need to reply.",
      "Please don't ask about results. We'll tell you when we're ready.",
      "We'd rather not talk about treatment. Normal chat is perfect.",
      "We'd love to hear about your week. Something normal would be lovely.",
      "We'd love a distraction. Fancy a walk or a cuppa?",
      "A meal dropped round would really help this week.",
      "We could do with a lift to the clinic this week.",
      "A hand with the dog or the kids would be amazing this week.",
      "We need a bit of space this week, but we love you.",
      "We might go quiet for a bit. It's not you, we just need time.",
      "Please keep this between us for now.",
      "If you have baby or pregnancy news, we'd love to hear it from you privately first.",
    ],
  },
  {
    group: "Thanks",
    items: ["Thank you for being there for us.", "Your messages have meant so much.", "We couldn't do this without you."],
  },
];

/** A longer message explaining what helps, for people who don't know what to say. */
export const HOW_TO_SUPPORT_US =
  "We wanted to let you know we're going through fertility treatment. It's a lot, so here's what helps us:\n\n" +
  "• A simple \"thinking of you\" message, with no need to reply\n" +
  "• Normal chat and distractions\n" +
  "• Letting us share news when we're ready\n\n" +
  "What's harder:\n\n" +
  "• Being asked if there's any news\n" +
  "• Advice like \"just relax\"\n" +
  "• Stories about other people's treatment\n\n" +
  "Thank you for being there.";

function read(): CircleData {
  try {
    const v = JSON.parse(localStorage.getItem(CIRCLE_KEY) || "null");
    if (v && v.v === 1 && Array.isArray(v.people) && Array.isArray(v.updates)) {
      return {
        v: 1,
        people: v.people.filter((p: CirclePerson) => p && typeof p.id === "string" && typeof p.name === "string"),
        updates: v.updates.filter((u: CircleUpdate) => u && typeof u.id === "string" && typeof u.text === "string" && Array.isArray(u.to)),
      };
    }
  } catch {
    /* nothing saved yet */
  }
  return { v: 1, people: [], updates: [] };
}

function write(d: CircleData) {
  try {
    localStorage.setItem(CIRCLE_KEY, JSON.stringify(d));
  } catch {
    /* storage full or blocked */
  }
  window.dispatchEvent(new Event(CIRCLE_EVENT));
}

const newId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function readCircle() {
  return read();
}

export function addPerson(name: string) {
  const n = name.trim().slice(0, 40);
  if (!n) return;
  const d = read();
  if (d.people.some((p) => p.name.toLowerCase() === n.toLowerCase())) return;
  d.people.push({ id: newId("p"), name: n });
  write(d);
}

export function removePerson(id: string) {
  const d = read();
  d.people = d.people.filter((p) => p.id !== id);
  d.updates = d.updates.map((u) => ({ ...u, to: u.to.filter((t) => t !== id) }));
  write(d);
}

export function recordUpdate(text: string, to: string[]) {
  const d = read();
  d.updates.unshift({ id: newId("u"), text: text.trim().slice(0, 2000), to, at: new Date().toISOString() });
  d.updates = d.updates.slice(0, 50);
  write(d);
}

export function deleteUpdate(id: string) {
  const d = read();
  d.updates = d.updates.filter((u) => u.id !== id);
  write(d);
}

/** When each person was last sent an update. */
export function lastTold(d = read()): Record<string, string> {
  const out: Record<string, string> = {};
  for (const u of d.updates) for (const id of u.to) if (!out[id] || u.at > out[id]) out[id] = u.at;
  return out;
}

export function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Open the phone's share sheet, or WhatsApp / text as a fallback. Returns how it was sent. */
export async function shareText(text: string, via: "share" | "whatsapp" | "sms"): Promise<boolean> {
  if (via === "share" && typeof navigator.share === "function") {
    try {
      await navigator.share({ text });
      return true;
    } catch {
      return false; // cancelled
    }
  }
  const url = via === "whatsapp" ? `https://wa.me/?text=${encodeURIComponent(text)}` : `sms:?&body=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener");
  return true;
}
