// Reminders in the iPhone app. Apple delivers them (APNs), so the app saves this
// phone's Apple notification address as a row in push_subscriptions, starting "apns:".
// The reminder service sends to those rows through Apple instead of web push.
import { PushNotifications } from "@capacitor/push-notifications";
import { getSyncState, supabase } from "./sync";

const KEY = "hb-apns-endpoint";

function savedEndpoint() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Ask Apple for this phone's notification address (waits up to 15 seconds). */
function appleAddress(): Promise<string | null> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value: string | null) => {
      if (done) return;
      done = true;
      void ok.then((h) => h.remove());
      void bad.then((h) => h.remove());
      resolve(value);
    };
    const ok = PushNotifications.addListener("registration", (t) => finish(t.value || null));
    const bad = PushNotifications.addListener("registrationError", () => finish(null));
    window.setTimeout(() => finish(null), 15_000);
    void PushNotifications.register().catch(() => finish(null));
  });
}

async function saveAddress(token: string) {
  const userId = getSyncState().session?.user.id;
  if (!userId) return "Please log in first.";
  const endpoint = `apns:${token}`;
  const old = savedEndpoint();
  if (old && old !== endpoint) await supabase.from("push_subscriptions").delete().eq("endpoint", old);
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ user_id: userId, endpoint, p256dh: "", auth: "" }, { onConflict: "endpoint" });
  if (error) return "Couldn't save this phone. Please try again.";
  try {
    localStorage.setItem(KEY, endpoint);
  } catch {
    /* still saved online */
  }
  return null;
}

export async function nativePushStatus(): Promise<"blocked" | "off" | "on"> {
  const { receive } = await PushNotifications.checkPermissions();
  if (receive === "denied") return "blocked";
  if (receive !== "granted" || !savedEndpoint()) return "off";
  // Keep the server copy in step (Apple can change the address).
  const token = await appleAddress();
  if (token) await saveAddress(token);
  return "on";
}

export async function nativeTurnOn(): Promise<string | null> {
  const { receive } = await PushNotifications.requestPermissions();
  if (receive !== "granted") {
    return receive === "denied"
      ? "Notifications are blocked for this app. You can allow them in your phone's Settings."
      : "Reminders weren't switched on.";
  }
  const token = await appleAddress();
  if (!token) return "Couldn't switch on reminders on this phone. Please try again.";
  return saveAddress(token);
}

/** Stop reminders reaching this phone (switching off, or logging out). */
export async function nativeTurnOff() {
  const endpoint = savedEndpoint();
  if (!endpoint) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing saved */
  }
}

/** Tapping a reminder (or its "Taken" button) opens the right page. Call once at start-up. */
export function startNativeReminderTaps() {
  void PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
    const data = (action.notification.data ?? {}) as { url?: string; taken?: string };
    const path =
      action.actionId === "taken" && data.taken
        ? `#/medication?taken=${encodeURIComponent(data.taken)}`
        : data.url || "";
    if (path.startsWith("#")) window.location.hash = path.slice(1);
  });
}
