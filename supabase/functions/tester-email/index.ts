// Sends the branded tester emails (waiting list, invitation, reminder and features) through Resend when a
// moderator taps the button in the tester inbox, and notes when it was sent.
// A test copy can also be sent to any address with the cron secret.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { WAITLIST_SUBJECT, waitlistHtml, waitlistText } from "./waitlist.ts";
import { INVITE_SUBJECT, inviteHtml, inviteText } from "./invite.ts";
import { REMINDER_SUBJECT, reminderHtml, reminderText } from "./reminder.ts";
import { FEATURES_SUBJECT, featuresHtml, featuresText } from "./features.ts";
import { WELCOME_SUBJECT, welcomeHtml, welcomeText } from "./welcome.ts";
import { newsHtml, newsText, PICTURES, type News } from "./news.ts";
import { checkStatuses, importFromResend, logFailed, logSent, logStart, recordClick, trackLinks, type LogMeta } from "./history.ts";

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

type Who = { userId?: string | null; testerId?: string | null };

// Sends one of the tester emails. With `who`, it's a real send: it goes in Email history.
async function send(kind: Kind, to: string, firstName: string, idempotencyKey: string, who?: Who) {
  const e = EMAILS[kind];
  if (!who) {
    await deliver(to, e.subject, e.html(firstName), e.text(firstName), idempotencyKey);
    return;
  }
  await deliverLogged({ kind, subject: e.subject, to, firstName, ...who }, e.html(firstName), e.text(firstName), idempotencyKey);
}

// Sends and records it in Email history, with links that note a tap.
async function deliverLogged(meta: LogMeta, html: string, text: string, idempotencyKey: string) {
  const db = serviceDb();
  const logId = await logStart(db, meta);
  const tracked = trackLinks(html, logId);
  try {
    const resendId = await deliver(meta.to, meta.subject, tracked.html, text, idempotencyKey);
    await logSent(db, logId, resendId, tracked.links);
  } catch (e) {
    await logFailed(db, logId);
    throw e;
  }
}

async function deliver(to: string, subject: string, html: string, text: string, idempotencyKey: string): Promise<string | null> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject, html, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json().catch(() => ({}));
  return typeof j?.id === "string" ? j.id : null;
}

const firstWord = (s: unknown) => String(s ?? "").trim().split(/\s+/)[0];

// Welcome emails: runs every 10 minutes (scheduled with pg_cron). Sends to accounts made at
// least 15 minutes ago (so a partner has usually linked by then) and in the last 7 days, that
// haven't had one yet. Accounts that existed before this started are marked as already welcomed.
async function sendWelcomes() {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const now = Date.now();
  const { data: due, error } = await db
    .from("profiles")
    .select("id,display_name")
    .is("welcome_sent_at", null)
    .lte("created_at", new Date(now - 15 * 60_000).toISOString())
    .gte("created_at", new Date(now - 7 * 86_400_000).toISOString())
    .limit(20);
  if (error) throw new Error(error.message);
  let sent = 0;
  for (const person of due ?? []) {
    const { data: got } = await db.auth.admin.getUserById(person.id);
    const user = got?.user;
    // Wait until they've confirmed their email (if that's switched on).
    if (!user?.email || (!user.email_confirmed_at && !user.confirmed_at)) continue;
    const first = firstWord(person.display_name) || "there";
    if (first.toLowerCase() === "tester") {
      await db.from("profiles").update({ welcome_sent_at: new Date().toISOString() }).eq("id", person.id);
      continue;
    }
    // Claim it first, so it can never be sent twice.
    const { data: claimed } = await db
      .from("profiles")
      .update({ welcome_sent_at: new Date().toISOString() })
      .eq("id", person.id)
      .is("welcome_sent_at", null)
      .select("id");
    if (!claimed?.length) continue;
    const { data: link } = await db
      .from("partner_links")
      .select("owner_id")
      .eq("partner_id", person.id)
      .eq("status", "accepted")
      .limit(1)
      .maybeSingle();
    let linkedName: string | null = null;
    if (link) {
      const { data: owner } = await db.from("profiles").select("display_name").eq("id", link.owner_id).maybeSingle();
      linkedName = firstWord(owner?.display_name) || null;
    }
    try {
      await deliverLogged(
        { kind: "welcome", subject: WELCOME_SUBJECT, to: user.email, firstName: first, userId: person.id },
        welcomeHtml(first, linkedName),
        welcomeText(first, linkedName),
        `welcome-v1-${person.id}`,
      );
      sent++;
    } catch (e) {
      console.error("welcome", e);
      // Let the next run try again.
      await db.from("profiles").update({ welcome_sent_at: null }).eq("id", person.id);
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  return sent;
}

const FUNCTION_URL = "https://ctlpbuoqgfxjfrysumzf.supabase.co/functions/v1/tester-email";
const unsubscribePage = (token: string) => `https://www.hatchandbloom.co.uk/unsubscribe/?t=${token}`;
const serviceDb = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One-tap unsubscribe, from the link in a news email (or the mail app's own unsubscribe button).
async function unsubscribe(token: string): Promise<boolean> {
  if (!UUID.test(token)) return false;
  const { data, error } = await serviceDb().rpc("unsubscribe_with_token", { p_token: token });
  if (error) console.error("unsubscribe", error);
  return data === true;
}

type Recipient = { email: string; firstName: string; token: string; userId?: string; testerId?: string };

// Everyone who said yes: account holders (and linked partners, who choose for themselves),
// plus people on the waiting list who ticked the box. Each email address only once.
async function newsAudience(): Promise<{ list: Recipient[]; fromApp: number; fromWaitlist: number }> {
  const db = serviceDb();
  const { data: yes } = await db.from("profiles").select("id,display_name").eq("marketing_opt_in", true);
  const ids = (yes ?? []).map((p) => p.id as string);
  if (ids.length) await db.from("marketing_tokens").upsert(ids.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
  const { data: tokens } = ids.length ? await db.from("marketing_tokens").select("user_id,token").in("user_id", ids) : { data: [] };
  const tokenOf = new Map((tokens ?? []).map((t) => [t.user_id as string, t.token as string]));
  const emails = new Map<string, string>();
  const allAccountEmails = new Set<string>();
  for (let page = 1; page < 20; page++) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    for (const u of data?.users ?? []) {
      if (!u.email) continue;
      emails.set(u.id, u.email);
      allAccountEmails.add(u.email.toLowerCase());
    }
    if ((data?.users ?? []).length < 1000) break;
  }
  const seen = new Set<string>();
  const list: Recipient[] = [];
  let fromApp = 0;
  for (const p of yes ?? []) {
    const email = emails.get(p.id);
    const first = firstWord(p.display_name);
    if (!email || first.toLowerCase() === "tester" || !tokenOf.has(p.id) || seen.has(email.toLowerCase())) continue;
    seen.add(email.toLowerCase());
    list.push({ email, firstName: first || "there", token: tokenOf.get(p.id)!, userId: p.id });
    fromApp++;
  }
  // The waiting list: skip anyone who now has an account (their account choice counts instead).
  const { data: waiting } = await db.from("tester_requests").select("id,email,first_name,unsubscribe_token").eq("marketing_opt_in", true);
  let fromWaitlist = 0;
  for (const w of waiting ?? []) {
    const e = String(w.email).toLowerCase();
    if (seen.has(e) || allAccountEmails.has(e)) continue;
    seen.add(e);
    list.push({ email: w.email, firstName: firstWord(w.first_name) || "there", token: w.unsubscribe_token, testerId: w.id });
    fromWaitlist++;
  }
  return { list, fromApp, fromWaitlist };
}

const cleanNews = (n: Record<string, unknown>): News => ({
  subject: String(n.subject ?? "").trim().slice(0, 150),
  picture: PICTURES.includes(String(n.picture)) ? String(n.picture) : null,
  body: String(n.body ?? "").slice(0, 5000),
  button_label: n.button_label ? String(n.button_label).trim().slice(0, 40) : null,
  button_url: /^https:\/\//.test(String(n.button_url ?? "")) ? String(n.button_url).trim() : null,
});

const oneClickHeaders = (token: string) => ({
  "List-Unsubscribe": `<${FUNCTION_URL}?unsubscribe=${token}>, <mailto:${REPLY_TO}?subject=Unsubscribe>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

// Up to 100 emails in one request to Resend, each recorded in Email history.
async function deliverBatch(items: Recipient[], n: News, newsId: string, key: string) {
  const db = serviceDb();
  const prepared = [];
  for (const r of items) {
    const logId = await logStart(db, { kind: "news", subject: n.subject, to: r.email, firstName: r.firstName, userId: r.userId, testerId: r.testerId, newsId });
    prepared.push({ r, logId, ...trackLinks(newsHtml(n, r.firstName, unsubscribePage(r.token)), logId) });
  }
  const res = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify(prepared.map(({ r, html }) => ({
      from: FROM,
      to: [r.email],
      reply_to: REPLY_TO,
      subject: n.subject,
      html,
      text: newsText(n, r.firstName, unsubscribePage(r.token)),
      headers: oneClickHeaders(r.token),
    }))),
  });
  if (!res.ok) {
    for (const p of prepared) await logFailed(db, p.logId);
    throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const j = await res.json().catch(() => ({}));
  const ids: unknown[] = Array.isArray(j?.data) ? j.data.map((d: { id?: string }) => d?.id) : [];
  for (let i = 0; i < prepared.length; i++) {
    const id = ids[i];
    await logSent(db, prepared[i].logId, typeof id === "string" ? id : null, prepared[i].links);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  // One-tap unsubscribe: from mail apps (token in the address) or the website page (token in the body).
  const urlToken = new URL(req.url).searchParams.get("unsubscribe");
  if (urlToken) return reply({ unsubscribed: await unsubscribe(urlToken) });

  if (!Deno.env.get("RESEND_API_KEY")) return reply({ error: "Email isn't set up yet." }, 500);
  const body = await req.json().catch(() => ({}));
  if (typeof body.unsubscribe === "string") return reply({ unsubscribed: await unsubscribe(body.unsubscribe) });

  // A tap on a link in an email, from the website's /go/ page: note it and say where to go.
  if (typeof body.go === "string") return reply({ url: await recordClick(serviceDb(), body.go, Number(body.l)) });

  // Bring in emails Resend still has that aren't in Email history yet (run from the server only).
  if (body.kind === "import-history") {
    if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return reply({ error: "Not allowed" }, 401);
    try {
      return reply(await importFromResend(serviceDb(), {
        [WELCOME_SUBJECT]: "welcome",
        [WAITLIST_SUBJECT]: "waitlist",
        [INVITE_SUBJECT]: "invite",
        [REMINDER_SUBJECT]: "reminder",
        [FEATURES_SUBJECT]: "features",
      }));
    } catch (e) {
      console.error("import-history", e);
      return reply({ error: (e as Error).message }, 500);
    }
  }

  // Welcome emails: from the schedule, or a test copy of either version.
  if (body.kind === "welcome") {
    if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return reply({ error: "Not allowed" }, 401);
    try {
      if (body.testTo) {
        const first = String(body.testName ?? "Amelia");
        const linked = body.testLinked ? String(body.testLinked) : null;
        await deliver(String(body.testTo), WELCOME_SUBJECT, welcomeHtml(first, linked), welcomeText(first, linked), `test-${crypto.randomUUID()}`);
        return reply({ sent: true, test: true });
      }
      const sent = await sendWelcomes();
      // Also find out whether recent emails were delivered (Resend only keeps this for a day).
      const checked = await checkStatuses(serviceDb());
      return reply({ sent, checked });
    } catch (e) {
      console.error("welcome", e);
      return reply({ error: (e as Error).message }, 500);
    }
  }

  const kind = body.kind as Kind;
  if ((kind as string) !== "news" && (kind as string) !== "history" && !Object.hasOwn(EMAILS, kind)) return reply({ error: "Unknown email." }, 400);

  // Test copy, sent from the server only.
  if (req.headers.get("x-cron-secret")) {
    if (!Object.hasOwn(EMAILS, kind)) return reply({ error: "Unknown email." }, 400);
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

  // Email history (moderators): check for delivery updates now.
  if ((kind as string) === "history") return reply({ checked: await checkStatuses(db, 15) });

  // News emails (moderators): preview, who it goes to, a test copy, and sending.
  if (body.kind === "news") {
    const { data: me } = await asUser.auth.getUser();
    if (!me.user?.email) return reply({ error: "Not allowed" }, 403);
    const { data: myProfile } = await db.from("profiles").select("display_name").eq("id", me.user.id).maybeSingle();
    const myFirst = firstWord(myProfile?.display_name) || "there";
    if (body.action === "preview") return reply({ html: newsHtml(cleanNews(body.news ?? {}), myFirst, "#") });
    if (body.action === "audience") {
      const a = await newsAudience();
      return reply({ total: a.list.length, fromApp: a.fromApp, fromWaitlist: a.fromWaitlist });
    }
    const { data: row } = await db.from("news_emails").select("*").eq("id", String(body.id)).maybeSingle();
    if (!row) return reply({ error: "That email has been deleted." }, 404);
    const n = cleanNews(row);
    if (!n.subject || !n.body.trim()) return reply({ error: "Please add a subject and a message first." }, 400);
    if (body.action === "test") {
      try {
        await deliver(me.user.email, `[Test] ${n.subject}`, newsHtml(n, myFirst, unsubscribePage("test")), newsText(n, myFirst, unsubscribePage("test")), `news-test-${row.id}-${Date.now()}`);
      } catch (e) {
        console.error("news test", e);
        return reply({ error: "The test didn't send. Please try again." }, 502);
      }
      return reply({ sent: true, test: true });
    }
    if (body.action === "send") {
      // Claim it first, so it can never go out twice.
      const { data: claimed } = await db.from("news_emails").update({ status: "sending" }).eq("id", row.id).eq("status", "draft").select("id");
      if (!claimed?.length) return reply({ error: "This email has already been sent." }, 409);
      const { list } = await newsAudience();
      let sent = 0;
      let failed = 0;
      for (let i = 0; i < list.length; i += 100) {
        const chunk = list.slice(i, i + 100);
        try {
          await deliverBatch(chunk, n, row.id, `news-${row.id}-${i}`);
          sent += chunk.length;
        } catch (e) {
          console.error("news send", e);
          failed += chunk.length;
        }
      }
      await db.from("news_emails").update({ status: "sent", sent_at: new Date().toISOString(), sent_count: sent }).eq("id", row.id);
      return reply({ sent, failed });
    }
    return reply({ error: "Unknown action." }, 400);
  }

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
        await send("features", u.email!, firstName(u) || "there", `features-v1-${u.id}`, { userId: u.id });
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
    await send(kind, r.email, r.first_name, `${kind}-${r.id}-${Date.now()}`, { testerId: r.id });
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
