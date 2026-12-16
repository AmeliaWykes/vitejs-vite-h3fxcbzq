// Email history: records each email the app sends (for the Email history page in Moderator tools),
// sends links through the website's /go/ page so we can see if someone tapped one, and asks Resend
// whether recent emails were delivered. No open tracking.
// deno-lint-ignore-file no-explicit-any
type Db = any;

export type LogKind = "welcome" | "waitlist" | "invite" | "reminder" | "features" | "news";
export type LogMeta = {
  kind: LogKind;
  subject: string;
  to: string;
  firstName?: string | null;
  userId?: string | null;
  testerId?: string | null;
  newsId?: string | null;
};

const GO = "https://www.hatchandbloom.co.uk/go/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Adds a row before sending, so the email's links can point at it. Returns its id (or null if that failed). */
export async function logStart(db: Db, m: LogMeta): Promise<string | null> {
  const { data, error } = await db
    .from("email_log")
    .insert({
      kind: m.kind,
      subject: m.subject,
      to_email: m.to,
      first_name: m.firstName ?? null,
      user_id: m.userId ?? null,
      tester_request_id: m.testerId ?? null,
      news_id: m.newsId ?? null,
    })
    .select("id")
    .single();
  if (error) console.error("email_log insert", error);
  return data?.id ?? null;
}

/**
 * Sends the email's web links through /go/ so a tap is recorded. Leaves unsubscribe links, email
 * addresses and anything that isn't https alone. Returns the new HTML and the original links.
 */
export function trackLinks(html: string, logId: string | null): { html: string; links: string[] } {
  if (!logId) return { html, links: [] };
  const links: string[] = [];
  const out = html.replace(/href="(https:\/\/[^"]+)"/g, (whole, raw: string) => {
    const url = raw.replace(/&amp;/g, "&");
    if (/\/unsubscribe\b|[?&]unsubscribe=/.test(url) || url.startsWith("https://fonts.")) return whole;
    let i = links.indexOf(url);
    if (i < 0) i = links.push(url) - 1;
    return `href="${GO}?e=${logId}&amp;l=${i}"`;
  });
  return { html: out, links };
}

export async function logSent(db: Db, id: string | null, resendId: string | null, links: string[]) {
  if (!id) return;
  await db.from("email_log").update({ status: "sent", resend_id: resendId, links }).eq("id", id);
}

export async function logFailed(db: Db, id: string | null) {
  if (!id) return;
  await db.from("email_log").update({ status: "failed" }).eq("id", id);
}

/** From the /go/ page: note the tap and say where the link goes. */
export async function recordClick(db: Db, id: string, index: number): Promise<string | null> {
  if (!UUID.test(id) || !Number.isInteger(index) || index < 0 || index > 50) return null;
  const { data: row } = await db.from("email_log").select("links,clicked_at,click_count").eq("id", id).maybeSingle();
  const url = Array.isArray(row?.links) ? row.links[index] : null;
  if (typeof url !== "string" || !url.startsWith("https://")) return null;
  await db
    .from("email_log")
    .update({ clicked_at: row.clicked_at ?? new Date().toISOString(), click_count: (row.click_count ?? 0) + 1 })
    .eq("id", id);
  return url;
}

const STATUS: Record<string, string> = {
  delivered: "delivered",
  opened: "delivered",
  clicked: "delivered",
  bounced: "bounced",
  complained: "complained",
  delivery_delayed: "delayed",
  failed: "failed",
};

/**
 * Asks Resend what happened to emails sent in the last day that we don't have an answer for yet.
 * (Resend only keeps this for a short time, so it runs every 10 minutes with the welcome emails.)
 */
export async function checkStatuses(db: Db, limit = 25): Promise<number> {
  const since = new Date(Date.now() - 23 * 3600_000).toISOString();
  const { data: rows } = await db
    .from("email_log")
    .select("id,resend_id")
    .in("status", ["sent", "delayed"])
    .not("resend_id", "is", null)
    .gte("sent_at", since)
    .order("status_checked_at", { ascending: true, nullsFirst: true })
    .limit(limit);
  let changed = 0;
  for (const r of rows ?? []) {
    try {
      const res = await fetch(`https://api.resend.com/emails/${r.resend_id}`, {
        headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}` },
      });
      const now = new Date().toISOString();
      if (res.ok) {
        const j = await res.json();
        const next = STATUS[String(j.last_event ?? "")];
        await db.from("email_log").update(next ? { status: next, status_checked_at: now } : { status_checked_at: now }).eq("id", r.id);
        if (next) changed++;
      } else {
        await db.from("email_log").update({ status_checked_at: now }).eq("id", r.id);
      }
    } catch (e) {
      console.error("email status", e);
    }
    await new Promise((res) => setTimeout(res, 550));
  }
  return changed;
}

/**
 * Brings in emails Resend still has (it keeps them for about a day) that aren't in Email history yet,
 * e.g. ones sent before Email history existed. Only our own emails are matched, by subject. Test copies
 * (subject starting "[Test]", or the features email to a moderator) are left out.
 */
export async function importFromResend(db: Db, subjects: Record<string, LogKind>): Promise<{ added: number; seen: number }> {
  const all: any[] = [];
  let after: string | null = null;
  for (let page = 0; page < 10; page++) {
    const url = new URL("https://api.resend.com/emails");
    url.searchParams.set("limit", "100");
    if (after) url.searchParams.set("after", after);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}` } });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const j = await res.json();
    const data = Array.isArray(j?.data) ? j.data : [];
    all.push(...data);
    if (!j?.has_more || !data.length) break;
    after = data[data.length - 1].id;
    await new Promise((r) => setTimeout(r, 550));
  }
  const { data: known } = await db.from("email_log").select("resend_id").not("resend_id", "is", null);
  const have = new Set((known ?? []).map((k: any) => k.resend_id));
  const { data: news } = await db.from("news_emails").select("id,subject").eq("status", "sent");
  const newsBySubject = new Map((news ?? []).map((n: any) => [n.subject, n.id]));
  const { data: mods } = await db.from("forum_moderators").select("user_id");
  const modIds = new Set((mods ?? []).map((m: any) => m.user_id));
  const users = new Map<string, string>();
  for (let page = 1; page < 20; page++) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    for (const u of data?.users ?? []) if (u.email) users.set(u.email.toLowerCase(), u.id);
    if ((data?.users ?? []).length < 1000) break;
  }
  const { data: testers } = await db.from("tester_requests").select("id,email,first_name");
  const testerBy = new Map((testers ?? []).map((t: any) => [String(t.email).toLowerCase(), t]));
  const { data: profiles } = await db.from("profiles").select("id,display_name");
  const nameOf = new Map((profiles ?? []).map((p: any) => [p.id, String(p.display_name ?? "").trim().split(/\s+/)[0]]));

  const rows = [];
  for (const e of all) {
    if (!e?.id || have.has(e.id)) continue;
    const subject = String(e.subject ?? "");
    const newsId = newsBySubject.get(subject) ?? null;
    const kind: LogKind | undefined = newsId ? "news" : subjects[subject];
    if (!kind) continue;
    const to = String(Array.isArray(e.to) ? e.to[0] : e.to ?? "").trim();
    if (!to) continue;
    const userId = users.get(to.toLowerCase()) ?? null;
    if (kind === "features" && userId && modIds.has(userId)) continue; // a test copy
    const tester = testerBy.get(to.toLowerCase());
    rows.push({
      kind,
      subject,
      news_id: newsId,
      to_email: to,
      first_name: (userId && nameOf.get(userId)) || tester?.first_name || null,
      user_id: kind === "welcome" || kind === "features" || kind === "news" ? userId : null,
      tester_request_id: kind === "waitlist" || kind === "invite" || kind === "reminder" ? tester?.id ?? null : null,
      resend_id: e.id,
      status: STATUS[String(e.last_event ?? "")] ?? "sent",
      sent_at: e.created_at ?? new Date().toISOString(),
      status_checked_at: new Date().toISOString(),
    });
  }
  // Earlier "from records" rows for the same email and person are replaced by the fuller Resend ones.
  for (const r of rows) {
    if (r.tester_request_id) {
      await db.from("email_log").delete().eq("from_records", true).eq("kind", r.kind).eq("tester_request_id", r.tester_request_id)
        .gte("sent_at", new Date(new Date(r.sent_at).getTime() - 5 * 60_000).toISOString())
        .lte("sent_at", new Date(new Date(r.sent_at).getTime() + 5 * 60_000).toISOString());
    }
  }
  if (rows.length) {
    const { error } = await db.from("email_log").insert(rows);
    if (error) throw new Error(error.message);
  }
  return { added: rows.length, seen: all.length };
}
