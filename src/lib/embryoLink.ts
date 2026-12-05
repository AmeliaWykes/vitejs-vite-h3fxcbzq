/**
 * Links the lab's embryo updates (logged on the egg collection appointment) with the embryo bank
 * on the About you page. When the lab says embryos were frozen or transferred, the matching
 * embryos can be added to the bank in one tap, so the numbers don't have to be typed twice.
 */

const UPDATES_KEY = "ivf-embryo-updates";
const BANK_KEY = "ivf-embryo-bank";
export const BANK_CHANGED = "ivf-embryo-bank-updated";

type Rec = Record<string, unknown>;

function readArray(key: string): Rec[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
  } catch {
    return [];
  }
}

const count = (v: unknown) => {
  const n = Number(String(v ?? "").trim());
  return String(v ?? "").trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};

export interface LabGap {
  collectionDate: string;
  roundNumber: number;
  frozen: number | null;
  transferred: number | null;
  day5: number;
  day6: number;
  inBankFrozen: number;
  inBankTransferred: number;
  /** How many embryos the bank is missing, compared with what the lab said. */
  missingFrozen: number;
  missingTransferred: number;
}

/** The round number the bank uses (or would use) for embryos from this collection date. */
function roundFor(bank: Rec[], collectionDate: string, others: string[]): number {
  const match = bank.find((e) => e.dateCollected === collectionDate && Number(e.roundNumber) > 0);
  if (match) return Number(match.roundNumber);
  const highest = Math.max(0, ...bank.map((e) => Number(e.roundNumber) || 0));
  // Collections not yet in the bank are numbered after it, in date order.
  const unplaced = others.filter((d) => !bank.some((e) => e.dateCollected === d)).sort();
  return highest + unplaced.indexOf(collectionDate) + 1;
}

/** One entry per egg collection with lab updates, comparing them with the embryo bank. */
export function labGaps(): LabGap[] {
  const bank = readArray(BANK_KEY);
  const rounds = readArray(UPDATES_KEY).filter((r) => typeof r.collectionDate === "string" && r.collectionDate);
  const dates = rounds.map((r) => String(r.collectionDate));
  return rounds
    .map((r) => {
      const date = String(r.collectionDate);
      const c = (r.counts ?? {}) as Rec;
      const roundNumber = roundFor(bank, date, dates);
      const mine = bank.filter((e) => e.dateCollected === date || (!e.dateCollected && Number(e.roundNumber) === roundNumber));
      const inBankFrozen = mine.filter((e) => e.status === "In Storage").length;
      // Embryos frozen and later transferred still count as "from the freezer".
      const inBankTransferred = mine.filter((e) => e.status === "Transferred" || e.status === "Pregnancy").length;
      const frozen = count(c.frozen);
      const transferred = count(c.transferred);
      const usedFromFreezer = Math.max(0, inBankTransferred - (transferred ?? 0));
      return {
        collectionDate: date,
        roundNumber,
        frozen,
        transferred,
        day5: count(c.day5) ?? 0,
        day6: count(c.day6) ?? 0,
        inBankFrozen,
        inBankTransferred,
        missingFrozen: frozen === null ? 0 : Math.max(0, frozen - inBankFrozen - usedFromFreezer),
        missingTransferred: transferred === null ? 0 : Math.max(0, transferred - Math.min(inBankTransferred, transferred)),
      };
    })
    .sort((a, b) => a.collectionDate.localeCompare(b.collectionDate));
}

export function gapFor(collectionDate: string): LabGap | undefined {
  return labGaps().find((g) => g.collectionDate === collectionDate);
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const plusDays = (key: string, days: number) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Adds the embryos the bank is missing for this collection. Returns how many were added. */
export function addLabEmbryosToBank(collectionDate: string): number {
  const gap = gapFor(collectionDate);
  if (!gap || gap.missingFrozen + gap.missingTransferred === 0) return 0;
  const bank = readArray(BANK_KEY);
  const now = new Date().toISOString();
  // Day 5 blastocysts first, then day 6, for the development day on each embryo.
  let d5 = gap.day5;
  const nextDay = () => {
    if (d5 > 0) {
      d5--;
      return "Day 5";
    }
    return gap.day6 > 0 ? "Day 6" : "";
  };
  const make = (status: string, transferDate: string) => ({
    id: newId(),
    roundNumber: gap.roundNumber,
    dateCollected: collectionDate,
    dateFertilised: plusDays(collectionDate, 1),
    developmentDay: nextDay(),
    grade: "",
    pgtaStatus: "Untested",
    pgtmStatus: "Untested",
    sex: "",
    fertilisationMethod: "",
    storageLocation: "",
    status,
    transferDate,
    createdAt: now,
    updatedAt: now,
    fromLabUpdates: true,
  });
  // Blastocysts already in the bank from their grades, beyond the number frozen, were the ones transferred.
  let toTransfer = gap.missingTransferred;
  if (toTransfer && gap.frozen !== null) {
    let spare = Math.max(0, gap.inBankFrozen - gap.frozen);
    for (const e of bank) {
      if (!toTransfer || !spare) break;
      if (e.dateCollected === collectionDate && e.status === "In Storage" && typeof e.labKey === "string") {
        e.status = "Transferred";
        e.updatedAt = now;
        toTransfer--;
        spare--;
      }
    }
  }
  const converted = gap.missingTransferred - toTransfer;
  const added = [
    ...Array.from({ length: toTransfer }, () => make("Transferred", "")),
    ...Array.from({ length: gap.missingFrozen }, () => make("In Storage", "")),
  ];
  try {
    localStorage.setItem(BANK_KEY, JSON.stringify([...bank, ...added]));
  } catch {
    return 0;
  }
  window.dispatchEvent(new Event(BANK_CHANGED));
  return added.length + converted;
}

/** Plain words for what's missing, e.g. "5 frozen embryos and 1 transferred". */
export function describeGap(g: LabGap): string {
  const parts: string[] = [];
  if (g.missingFrozen) parts.push(`${g.missingFrozen} frozen ${g.missingFrozen === 1 ? "embryo" : "embryos"}`);
  if (g.missingTransferred) parts.push(`${g.missingTransferred} transferred`);
  return parts.join(" and ");
}

/** Which blastocyst a bank embryo is, e.g. "day5-2" for the second day 5 blastocyst. */
export type BlastKey = `day5-${number}` | `day6-${number}`;

/** Grades already in the bank for this collection, by blastocyst (so the list shows edits made in the bank). */
export function bankGradesFor(collectionDate: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of readArray(BANK_KEY)) {
    if (e.dateCollected === collectionDate && typeof e.labKey === "string") out[e.labKey] = String(e.grade ?? "");
  }
  return out;
}

/**
 * Makes sure every day 5 and day 6 blastocyst from this collection is in the embryo bank,
 * with the grade typed on the egg collection appointment. Embryos already in the bank are
 * matched up rather than added twice, and a grade is never wiped by an empty box.
 * Returns how many embryos were added and how many grades changed.
 */
export function syncBlastocystsToBank(collectionDate: string, day5: string[], day6: string[]): { added: number; updated: number } {
  const bank = readArray(BANK_KEY);
  const dates = readArray(UPDATES_KEY)
    .map((r) => (typeof r.collectionDate === "string" ? r.collectionDate : ""))
    .filter(Boolean);
  const roundNumber = roundFor(bank, collectionDate, dates.includes(collectionDate) ? dates : [...dates, collectionDate]);
  const now = new Date().toISOString();
  let added = 0;
  let updated = 0;
  const wanted: { key: string; day: string; grade: string }[] = [
    ...day5.map((g, i) => ({ key: `day5-${i + 1}`, day: "Day 5", grade: g.trim() })),
    ...day6.map((g, i) => ({ key: `day6-${i + 1}`, day: "Day 6", grade: g.trim() })),
  ];
  for (const w of wanted) {
    let e = bank.find((x) => x.dateCollected === collectionDate && x.labKey === w.key);
    if (!e) {
      // An embryo already added for this collection (by hand or from the frozen count) gets matched up first.
      e =
        bank.find((x) => x.dateCollected === collectionDate && !x.labKey && x.developmentDay === w.day) ??
        bank.find((x) => x.dateCollected === collectionDate && !x.labKey && !x.developmentDay);
      if (e) {
        e.labKey = w.key;
        if (!e.developmentDay) e.developmentDay = w.day;
        e.updatedAt = now;
      }
    }
    if (!e) {
      e = {
        id: newId(),
        roundNumber,
        dateCollected: collectionDate,
        dateFertilised: plusDays(collectionDate, 1),
        developmentDay: w.day,
        grade: "",
        pgtaStatus: "Untested",
        pgtmStatus: "Untested",
        sex: "",
        fertilisationMethod: "",
        storageLocation: "",
        status: "In Storage",
        transferDate: "",
        createdAt: now,
        updatedAt: now,
        fromLabUpdates: true,
        labKey: w.key,
      };
      bank.push(e);
      added++;
    }
    if (w.grade && e.grade !== w.grade) {
      e.grade = w.grade;
      e.updatedAt = now;
      updated++;
    }
  }
  if (!added && !updated && !wanted.length) return { added, updated };
  try {
    localStorage.setItem(BANK_KEY, JSON.stringify(bank));
  } catch {
    return { added: 0, updated: 0 };
  }
  window.dispatchEvent(new Event(BANK_CHANGED));
  return { added, updated };
}
