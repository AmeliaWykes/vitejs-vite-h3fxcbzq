// Sends a reminder to an iPhone app through Apple (APNs).
// Needs these Supabase secrets, added by the account owner:
//   APNS_KEY     the .p8 key file's contents (from the Apple Developer account)
//   APNS_KEY_ID  that key's 10-character ID
//   APNS_TEAM_ID the Apple team ID
// Optional: APNS_SANDBOX=true for builds run straight from Xcode (TestFlight and the
// App Store use the normal, production service).
const TOPIC = "uk.co.hatchandbloom.app";

let cached: { jwt: string; madeAt: number } | null = null;

function b64url(bytes: Uint8Array | string) {
  const raw = typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes;
  let s = "";
  for (const b of raw) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function apnsReady() {
  return !!(Deno.env.get("APNS_KEY") && Deno.env.get("APNS_KEY_ID") && Deno.env.get("APNS_TEAM_ID"));
}

/** Apple's sign-in token, made fresh every 50 minutes (Apple allows up to an hour). */
async function appleToken() {
  if (cached && Date.now() - cached.madeAt < 50 * 60_000) return cached.jwt;
  const pem = Deno.env.get("APNS_KEY")!.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const header = b64url(JSON.stringify({ alg: "ES256", kid: Deno.env.get("APNS_KEY_ID") }));
  const claims = b64url(JSON.stringify({ iss: Deno.env.get("APNS_TEAM_ID"), iat: Math.floor(Date.now() / 1000) }));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${header}.${claims}`));
  cached = { jwt: `${header}.${claims}.${b64url(new Uint8Array(sig))}`, madeAt: Date.now() };
  return cached.jwt;
}

type Note = { title?: string; body?: string; url?: string; tag?: string; taken?: string; actions?: unknown };

/** Throws { statusCode: 410 } when Apple says the phone no longer has the app, like web push does. */
export async function sendApns(deviceToken: string, payload: string, ttlSeconds: number) {
  if (!apnsReady()) throw { statusCode: 0, message: "APNs not set up yet" };
  const note = JSON.parse(payload) as Note;
  const body = {
    aps: {
      alert: { title: note.title ?? "Hatch & Bloom", body: note.body ?? "" },
      sound: "default",
      ...(note.tag ? { "thread-id": note.tag } : {}),
      ...(note.taken ? { category: "DOSE" } : {}),
    },
    url: note.url ?? "",
    tag: note.tag ?? "",
    ...(note.taken ? { taken: note.taken } : {}),
  };
  const host = Deno.env.get("APNS_SANDBOX") === "true" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
  const res = await fetch(`https://${host}/3/device/${deviceToken}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${await appleToken()}`,
      "apns-topic": TOPIC,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "apns-expiration": String(Math.floor(Date.now() / 1000) + ttlSeconds),
      ...(note.tag ? { "apns-collapse-id": note.tag.slice(0, 64) } : {}),
    },
    body: JSON.stringify(body),
  });
  if (res.ok) return;
  const reason = ((await res.json().catch(() => ({}))) as { reason?: string }).reason ?? "";
  // The app was deleted, or the address is no longer valid: forget this phone.
  if (res.status === 410 || reason === "BadDeviceToken" || reason === "Unregistered") throw { statusCode: 410, message: reason };
  throw { statusCode: res.status, message: reason };
}
