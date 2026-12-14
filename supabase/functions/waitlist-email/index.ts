// Runs every couple of minutes (scheduled with pg_cron). Sends the branded
// "you're on the waiting list" email to new tester requests that haven't had
// it yet, through Resend, then notes when it was sent so the tester inbox
// shows it. Each person gets it once.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { WAITLIST_SUBJECT, waitlistHtml, waitlistText } from "./template.ts";

const FROM = "Amelia at Hatch & Bloom <hello@hatchandbloom.co.uk>";
const REPLY_TO = "hello@hatchandbloom.co.uk";
/** Only people who joined on or after this time get the email automatically. */
const SEND_FROM = "2026-12-13T00:00:00Z";
/** Give up on an address that keeps failing after this long. */
const RETRY_FOR_MS = 7 * 86_400_000;
const BATCH = 20;

async function send(key: string, to: string, firstName: string, id: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `waitlist-${id}` },
    body: JSON.stringify({
      from: FROM,
      to: [to],
      reply_to: REPLY_TO,
      subject: WAITLIST_SUBJECT,
      html: waitlistHtml(firstName),
      text: waitlistText(firstName),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return new Response("Not allowed", { status: 401 });
  }
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return Response.json({ skipped: "RESEND_API_KEY is not set" });

  const options = await req.json().catch(() => ({}));
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // Test: send the email to one address without touching anyone's request.
  if (typeof options.testTo === "string") {
    await send(key, options.testTo, String(options.testName ?? "Amelia"), `test-${Date.now()}`);
    return Response.json({ sent: 1, test: true });
  }

  const since = new Date(Math.max(Date.parse(SEND_FROM), Date.now() - RETRY_FOR_MS)).toISOString();
  const { data: rows, error } = await db
    .from("tester_requests")
    .select("id,first_name,email")
    .eq("status", "new")
    .is("waitlisted_at", null)
    .gte("created_at", since)
    .order("created_at")
    .limit(BATCH);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let sent = 0;
  const failed: string[] = [];
  for (const r of rows ?? []) {
    // Claim the row first so two runs can never send the same email twice.
    const { data: claimed } = await db
      .from("tester_requests")
      .update({ waitlisted_at: new Date().toISOString() })
      .eq("id", r.id)
      .is("waitlisted_at", null)
      .select("id");
    if (!claimed?.length) continue;
    try {
      await send(key, r.email, r.first_name, r.id);
      sent++;
    } catch (e) {
      // Let it try again next time.
      await db.from("tester_requests").update({ waitlisted_at: null }).eq("id", r.id);
      failed.push(`${r.id}: ${(e as Error).message}`);
    }
  }
  if (failed.length) console.error("waitlist-email failures", failed);
  return Response.json({ sent, failed: failed.length });
});
