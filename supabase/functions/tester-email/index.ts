// Sends the branded tester emails (waiting list, invitation, reminder and features) through Resend when a
// moderator taps the button in the tester inbox, and notes when it was sent.
// A test copy can also be sent to any address with the cron secret.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { WAITLIST_SUBJECT, waitlistHtml, waitlistText } from "./waitlist.ts";
import { INVITE_SUBJECT, inviteHtml, inviteText } from "./invite.ts";
import { REMINDER_SUBJECT, reminderHtml, reminderText } from "./reminder.ts";
import { FEATURES_SUBJECT, featuresHtml, featuresText } from "./features.ts";

const FROM = "Hatch & Bloom <hello@hatchandbloom.co.uk>";
const REPLY_TO = "hello@hatchandbloom.co.uk";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

type Kind = "waitlist" | "invite" | "reminder" | "features";
const EMAILS: Record<Kind, { subject: string; html: (n: string) => string; text: (n: string) => string }> = {
  waitlist: { subject: WAITLIST_SUBJECT, html: waitlistHtml, text: waitlistText },
  invite: { subject: INVITE_SUBJECT, html: inviteHtml, text: inviteText },
  reminder: { subject: REMINDER_SUBJECT, html: reminderHtml, text: reminderText },
  features: { subject: FEATURES_SUBJECT, html: featuresHtml, text: featuresText },
};

async function send(kind: Kind, to: string, firstName: string, idempotencyKey: string) {
  const e = EMAILS[kind];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject: e.subject, html: e.html(firstName), text: e.text(firstName) }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!Deno.env.get("RESEND_API_KEY")) return reply({ error: "Email isn't set up yet." }, 500);
  const body = await req.json().catch(() => ({}));
  const kind = body.kind as Kind;
  if (!Object.hasOwn(EMAILS, kind)) return reply({ error: "Unknown email." }, 400);

  // Test copy, sent from the server only.
  if (req.headers.get("x-cron-secret")) {
    if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return reply({ error: "Not allowed" }, 401);
    try {
      await send(kind, String(body.testTo), String(body.testName ?? "Amelia"), `test-${crypto.randomUUID()}`);
      return reply({ sent: true, test: true });
    } catch (e) {
      return reply({ error: (e as Error).message }, 502);
    }
  }

  // From the app: only moderators.
  const auth = req.headers.get("Authorization") ?? "";
  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data: isMod } = await asUser.rpc("forum_is_mod");
  if (isMod !== true) return reply({ error: "Not allowed" }, 403);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // The features email: a test copy to the moderator, or to everyone (with a preview of who first).
  // "Everyone" means each account holder, not linked partners or supporters, not the moderator
  // sending it, and not the "Tester" login made for Google Play's reviewers.
  if (kind === "features" && body.audience === "everyone") {
    const { data: me } = await asUser.auth.getUser();
    const { data: links } = await db.from("partner_links").select("partner_id");
    const partners = new Set((links ?? []).map((l) => l.partner_id as string));
    const { data: list, error } = await db.auth.admin.listUsers({ page: 1, perPage: 500 });
    if (error) return reply({ error: "Couldn't load the list. Please try again." }, 500);
    const firstName = (u: { user_metadata?: Record<string, unknown> }) =>
      String(u.user_metadata?.display_name ?? "").trim().split(/\s+/)[0];
    const people = list.users
      .filter((u) => u.email && u.id !== me.user?.id && !partners.has(u.id) && firstName(u).toLowerCase() !== "tester")
      .sort((x, y) => x.created_at.localeCompare(y.created_at));
    if (body.preview === true) return reply({ names: people.map((u) => firstName(u) || "No name") });
    let sent = 0;
    const failed: string[] = [];
    for (const u of people) {
      try {
        await send("features", u.email!, firstName(u) || "there", `features-v1-${u.id}`);
        sent++;
      } catch (e) {
        console.error("tester-email features", e);
        failed.push(firstName(u) || "No name");
      }
      await new Promise((r) => setTimeout(r, 600));
    }
    return reply({ sent, failed });
  }
  if (kind === "features") {
    if (body.toSelf !== true) return reply({ error: "Not ready to send yet." }, 400);
    const { data: u } = await asUser.auth.getUser();
    if (!u.user?.email) return reply({ error: "Not allowed" }, 403);
    const { data: p } = await db.from("profiles").select("display_name").eq("id", u.user.id).maybeSingle();
    const first = String(p?.display_name ?? "").trim().split(/\s+/)[0] || "there";
    try {
      await send("features", u.user.email, first, `features-test-${u.user.id}-${Date.now()}`);
    } catch (e) {
      console.error("tester-email", e);
      return reply({ error: "The email didn't send. Please try again." }, 502);
    }
    return reply({ sent: true, test: true });
  }
  const { data: r } = await db.from("tester_requests").select("id,first_name,email").eq("id", String(body.id)).maybeSingle();
  if (!r) return reply({ error: "That request has been deleted." }, 404);
  try {
    await send(kind, r.email, r.first_name, `${kind}-${r.id}-${Date.now()}`);
  } catch (e) {
    console.error("tester-email", e);
    return reply({ error: "The email didn't send. Please try again." }, 502);
  }
  const at = new Date().toISOString();
  await db
    .from("tester_requests")
    .update(kind === "invite" ? { status: "invited" } : kind === "reminder" ? { reminded_at: at } : { waitlisted_at: at })
    .eq("id", r.id);
  return reply({ sent: true, at });
});
