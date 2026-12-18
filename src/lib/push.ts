import { SUPABASE_URL } from "./supabaseConfig";
import { getSyncState, supabase } from "./sync";
import { NATIVE } from "./native";

/** Public half of the notification key pair (the private half lives in Supabase secrets). */
const VAPID_PUBLIC_KEY = "BM0aQITqMXSqd9cV2u7iACXbDTJwP4JQvJzH7LNuYxmS0IiPoCZ2Ci0QgoLhE-dUh3zxu9IIb-dCWYPdyT1Xr9Q";

export type PushStatus = "unsupported" | "needs-install" | "blocked" | "off" | "on";

function isIos() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isInstalled() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function keyBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function registration() {
  if (!("serviceWorker" in navigator)) return null;
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 4000)),
  ]);
}

async function saveSubscription(sub: PushSubscription) {
  const userId = getSyncState().session?.user.id;
  if (!userId) return "Please log in first.";
  const json = sub.toJSON();
  const row = { user_id: userId, endpoint: sub.endpoint, p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" };
  const { error } = await supabase.from("push_subscriptions").upsert(row, { onConflict: "endpoint" });
  return error ? "Couldn't save this phone. Please try again." : null;
}

export async function getPushStatus(): Promise<PushStatus> {
  // The iPhone app uses Apple's own notifications, not web push.
  if (NATIVE) return import("./nativePush").then((n) => n.nativePushStatus()).catch(() => "unsupported" as const);
  if (isIos() && !isInstalled()) return "needs-install";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  const reg = await registration();
  if (!reg) return "unsupported";
  const sub = await reg.pushManager.getSubscription();
  if (sub && Notification.permission === "granted") {
    await saveSubscription(sub); // keep the server copy in step
    return "on";
  }
  return "off";
}

export async function turnOnPush(): Promise<string | null> {
  if (NATIVE) return import("./nativePush").then((n) => n.nativeTurnOn());
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return permission === "denied"
      ? "Notifications are blocked for this app. You can allow them in your phone's Settings."
      : "Reminders weren't switched on.";
  }
  const reg = await registration();
  if (!reg) return "This phone can't receive reminders from the app.";
  try {
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
    return await saveSubscription(sub);
  } catch {
    return "Couldn't switch on reminders on this phone. Please try again.";
  }
}

export async function turnOffPush() {
  if (NATIVE) return import("./nativePush").then((n) => n.nativeTurnOff());
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe().catch(() => {});
}

export async function sendTestNotification(): Promise<string | null> {
  const token = getSyncState().session?.access_token;
  if (!token) return "Please log in first.";
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-reminders?test=1`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();
    if (!res.ok) return body.error ?? "Couldn't send a test.";
    return body.sent ? null : "This phone isn't set up for reminders yet. Switch them on first.";
  } catch {
    return "You seem to be offline. Please try again when you're connected.";
  }
}
