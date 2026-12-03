/**
 * Preview builds (VITE_DEMO=1) can't reach the database, so they skip logging
 * in and run on sample information kept only in that browser.
 */
export const DEMO = import.meta.env.VITE_DEMO === "1";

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
