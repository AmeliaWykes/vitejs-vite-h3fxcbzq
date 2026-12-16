/**
 * Preview builds (VITE_DEMO=1) can't reach the database, so they skip logging
 * in and run on sample information kept only in that browser.
 */
export const DEMO = import.meta.env.VITE_DEMO === "1";

/*
 * Pretend logging in, for the preview only. "login" opens the app with sample data;
 * "signup" starts an empty new account and runs the welcome tour, so each choice in
 * it can be tried. Nothing leaves the browser.
 */
const DEMO_MODE_KEY = "demo:mode";
const DEMO_NAME_KEY = "demo:name";
const DEMO_TOUR_KEY = "demo:tour-done";
const DEMO_PARTNER_KEY = "demo:partner";

export function demoMode(): "login" | "signup" | null {
  try {
    const v = localStorage.getItem(DEMO_MODE_KEY);
    return v === "login" || v === "signup" ? v : null;
  } catch {
    return null;
  }
}

export function demoName(): string {
  try {
    return localStorage.getItem(DEMO_NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function demoTourDone(): boolean {
  try {
    return localStorage.getItem(DEMO_TOUR_KEY) === "1";
  } catch {
    return true;
  }
}

export function markDemoTourDone() {
  try {
    localStorage.setItem(DEMO_TOUR_KEY, "1");
  } catch {
    /* ignore */
  }
}

/** The pretend linked partner's name ("" when nobody is linked). */
export function demoPartner(): string {
  if (!DEMO) return "";
  try {
    return localStorage.getItem(DEMO_PARTNER_KEY) || "";
  } catch {
    return "";
  }
}

const DEMO_AS_PARTNER_KEY = "demo:as-partner";

/** Preview only: see the app as the pretend partner would on their phone. */
export function demoAsPartner(): boolean {
  if (!DEMO || !demoPartner()) return false;
  try {
    return localStorage.getItem(DEMO_AS_PARTNER_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDemoAsPartner(on: boolean) {
  try {
    if (on) localStorage.setItem(DEMO_AS_PARTNER_KEY, "1");
    else localStorage.removeItem(DEMO_AS_PARTNER_KEY);
  } catch {
    /* ignore */
  }
  window.location.hash = "#/home";
  window.location.reload();
}

/** Link (or unlink, with "") a pretend partner, then reload so every screen updates. */
export function setDemoPartner(name: string) {
  try {
    if (name.trim()) localStorage.setItem(DEMO_PARTNER_KEY, name.trim());
    else {
      localStorage.removeItem(DEMO_PARTNER_KEY);
      localStorage.removeItem(DEMO_AS_PARTNER_KEY);
    }
  } catch {
    /* ignore */
  }
  window.location.reload();
}

function restart(mode: "login" | "signup" | null, name = "", marketing = false) {
  try {
    localStorage.clear();
    if (marketing) localStorage.setItem("hb-demo-marketing", "1");
    if (mode) localStorage.setItem(DEMO_MODE_KEY, mode);
    // The sample data comes with a pretend partner, Sam; a new account starts on its own.
    if (mode === "login") localStorage.setItem(DEMO_PARTNER_KEY, "Sam");
    if (name) localStorage.setItem(DEMO_NAME_KEY, name);
  } catch {
    /* ignore */
  }
  window.location.hash = mode ? "#/home" : "";
  window.location.reload();
}

/** Log in: the app with sample data. */
export const demoLogIn = () => restart("login");
/** Create an account: an empty account and the welcome tour. */
export const demoSignUp = (name: string, marketing = false) => restart("signup", name.trim(), marketing);
/** Back to the log in screen, clearing everything. */
export const demoStartAgain = () => restart(null);

function isoDate(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function seedDemoData() {
  if (!localStorage.getItem("ivf-clinic-questions")) {
    const q = (id: string, text: string) => ({ id, text, answer: "", askedOn: null, appointmentId: null, createdAt: new Date().toISOString() });
    localStorage.setItem("ivf-clinic-questions", JSON.stringify([
      q("demo-q1", "How thick does my lining need to be for transfer?"),
      q("demo-q2", "Should I keep taking aspirin after transfer?"),
    ]));
  }
  if (localStorage.getItem("ivf-profile")) return;
  const now = new Date().toISOString();
  const set = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
  set("ivf-profile", {
    preferredName: "Amelia",
    pronouns: "",
    cycleStage: "Frozen embryo transfer",
    frozenTransferProtocol: "Medicated",
    cycleDay: "8",
    clinic: "City Fertility",
  });
  set("ivf-key-date", { label: "Transfer day", date: isoDate(12) });
  const med = (id: string, name: string, dose: string, route: string, frequency: string, times: string[], stock: number, unit: string) => ({
    id, name, dose, route, frequency, times, startDate: isoDate(-6), endDate: isoDate(20), timezone: "Europe/London",
    remindersEnabled: true, reminderOffset: "15 minutes before", privateNotification: false, notes: "", isTaken: false,
    takenAt: null, createdAt: now, stockTrackingEnabled: true, stockQuantity: stock, stockUnit: unit, customStockUnit: "", stockUsedPerDose: 1,
  });
  set("ivf-medications", [
    med("demo-m1", "Estradiol valerate (Progynova)", "2 mg", "Orally", "Three times daily", ["08:00", "14:00", "20:00"], 30, "Tablets"),
    med("demo-m2", "Progesterone pessaries (Cyclogest)", "400 mg", "Vaginally", "Twice daily", ["08:00", "20:00"], 5, "Pessaries"),
    med("demo-m3", "Low-dose aspirin", "75 mg", "Orally", "Once daily", ["09:00"], 40, "Tablets"),
    med("demo-m4", "Clexane (enoxaparin)", "40 mg", "Injection", "Once daily", ["18:00"], 10, "Pre-filled syringes"),
  ]);
  const appt = (id: string, type: string, offset: number, time: string) => ({
    id, type, roundNumber: 1, date: isoDate(offset), time, clinic: "City Fertility", notes: "", hcgResult: "",
    eggsCollected: "", eggsMature: "", eggsFertilised: "", blastocysts: "", documents: [], createdAt: now, updatedAt: now,
  });
  set("ivf-appointments", [appt("demo-a1", "Ultrasound (Lining Scan)", 3, "09:15"), appt("demo-a2", "Embryo transfer", 12, "10:30")]);
  const embryo = (id: string, day: string, grade: string, status: string, pgta: string) => ({
    id, roundNumber: 1, dateCollected: isoDate(-60), dateFertilised: isoDate(-59), developmentDay: day, grade,
    pgtaStatus: pgta, pgtmStatus: "Untested", sex: "", fertilisationMethod: "ICSI", storageLocation: "City Fertility",
    status, transferDate: "", createdAt: now, updatedAt: now,
  });
  set("ivf-embryo-bank", [
    embryo("demo-e1", "Day 5", "4AA", "In Storage", "Euploid"),
    embryo("demo-e2", "Day 6", "5BB", "In Storage", "Untested"),
  ]);
}
