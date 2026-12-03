/**
 * Password rules for new passwords (sign-up, reset and change).
 *
 * The breach check uses Have I Been Pwned's free "range" service. The password never
 * leaves the phone: we send only the first 5 characters of its SHA-1 fingerprint, get
 * back every fingerprint that starts the same way, and compare them here on the phone.
 */

export const PASSWORD_MIN = 10;
export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters, with letters and numbers`;

/** Quick rules we can check straight away, without the internet. */
export function passwordRuleProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Please use at least ${PASSWORD_MIN} characters.`;
  if (!/[a-z]/i.test(password) || !/[0-9]/.test(password)) return "Please use a mix of letters and numbers.";
  return null;
}

async function sha1Hex(text: string) {
  const bytes = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** True if the password appears in a known data breach. False if not, or if we couldn't check. */
export async function isBreachedPassword(password: string): Promise<boolean> {
  try {
    if (!crypto?.subtle) return false;
    const hash = await sha1Hex(password);
    const prefix = hash.slice(0, 5);
    const rest = hash.slice(5);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true" },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return false;
    const body = await res.text();
    return body.split("\n").some((line) => {
      const [suffix, count] = line.trim().split(":");
      return suffix === rest && Number(count) > 0;
    });
  } catch {
    // No signal or the service is down: don't block the person, Supabase's own rules still apply.
    return false;
  }
}

/** Every check for a new password. Returns a friendly message, or null if it's fine. */
export async function newPasswordProblem(password: string): Promise<string | null> {
  const rule = passwordRuleProblem(password);
  if (rule) return rule;
  if (await isBreachedPassword(password)) {
    return "This password has appeared in a data breach somewhere else, so it isn't safe to use. Please choose a different one.";
  }
  return null;
}
