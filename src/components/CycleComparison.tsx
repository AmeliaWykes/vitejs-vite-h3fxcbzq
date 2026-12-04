import { useState, type CSSProperties, type ReactNode } from "react";
import { COLLECTION_MATCH, todayKey } from "../lib/treatmentDates";

/**
 * Rounds side by side: follicles at the last scan, the medication taken, eggs at each stage,
 * and what happened to the embryos. Built from what's already been saved elsewhere in the app.
 */

type Rec = Record<string, unknown>;

function readArray(key: string): Rec[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    const arr = Array.isArray(v) ? v : v && Array.isArray(v.appointments) ? v.appointments : [];
    return arr.filter((x: unknown) => x && typeof x === "object");
  } catch {
    return [];
  }
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => {
  const n = Number(String(v ?? "").replace(/[^\d.]/g, ""));
  return String(v ?? "").trim() !== "" && Number.isFinite(n) ? n : null;
};
const shift = (k: string, days: number) => {
  const d = new Date(`${k}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const nice = (k: string) => (k ? new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

interface Round {
  number: number;
  collected: string;
  follicles: number | null;
  bigFollicles: number | null;
  scanDate: string;
  meds: string[];
  eggs: number | null;
  mature: number | null;
  fertilised: number | null;
  blasts: number | null;
  embryos: number;
  frozen: number;
  transferred: number;
}

/** Sizes typed like "18, 17, 14mm" → how many are 16mm or more. */
function countBig(sizes: string): number {
  return (sizes.match(/\d+(\.\d+)?/g) ?? []).map(Number).filter((n) => n >= 16).length;
}

export function buildRounds(): Round[] {
  const today = todayKey();
  const results = readArray("ivf-results");
  const meds = readArray("ivf-medications");
  const embryos = readArray("ivf-embryo-bank");

  // Any egg collection that has happened, or that already has egg numbers saved.
  const found = readArray("ivf-appointments")
    .filter((a) => COLLECTION_MATCH.test(str(a.type)) && /^\d{4}-\d{2}-\d{2}$/.test(str(a.date)))
    .filter((a) => str(a.date) <= today || num(a.eggsCollected) !== null)
    .sort((a, b) => str(a.date).localeCompare(str(b.date)))
    .map((a, i) => ({
      date: str(a.date),
      roundNumber: Number(a.roundNumber) > 0 ? Number(a.roundNumber) : i + 1,
      eggsCollected: a.eggsCollected,
      eggsMature: a.eggsMature,
      eggsFertilised: a.eggsFertilised,
      blastocysts: a.blastocysts,
    }));

  // Rounds that only exist in the embryo bank (e.g. from before you used the app).
  const known = new Set(found.map((c) => c.roundNumber));
  embryos.forEach((e) => {
    const n = Number(e.roundNumber);
    if (n > 0 && !known.has(n)) {
      known.add(n);
      found.push({ date: str(e.dateCollected), roundNumber: n, eggsCollected: "", eggsMature: "", eggsFertilised: "", blastocysts: "" });
    }
  });
  const collections = found.sort((a, b) => a.roundNumber - b.roundNumber);

  return collections.map((c) => {
    const number = c.roundNumber;
    const hasDate = /^\d{4}-\d{2}-\d{2}$/.test(c.date);
    const from = hasDate ? shift(c.date, -21) : "";

    // The last follicle scan in the three weeks before collection.
    const scan = results
      .filter((r) => hasDate && str(r.resultFor) === "Follicle monitoring scan" && str(r.date) >= from && str(r.date) <= c.date && r.follicleMonitoring)
      .sort((a, b) => str(b.date).localeCompare(str(a.date)))[0];
    const fm = (scan?.follicleMonitoring ?? {}) as Rec;
    const left = num(fm.leftCount);
    const right = num(fm.rightCount);

    // Medication that overlapped the stimulation weeks.
    const roundMeds = meds
      .filter((m) => {
        const s = str(m.startDate);
        const e = str(m.endDate) || "9999-12-31";
        return hasDate && s && s <= c.date && e >= from;
      })
      .map((m) => [str(m.name), str(m.dose)].filter(Boolean).join(" "))
      .filter(Boolean);

    const mine = embryos.filter((e) => Number(e.roundNumber) === number);

    return {
      number,
      collected: c.date,
      follicles: left === null && right === null ? null : (left ?? 0) + (right ?? 0),
      bigFollicles: scan ? countBig(`${str(fm.leftSizes)} ${str(fm.rightSizes)}`) : null,
      scanDate: str(scan?.date),
      meds: [...new Set(roundMeds)],
      eggs: num(c.eggsCollected),
      mature: num(c.eggsMature),
      fertilised: num(c.eggsFertilised),
      blasts: num(c.blastocysts),
      embryos: mine.length,
      frozen: mine.filter((e) => e.status === "In Storage").length,
      transferred: mine.filter((e) => e.status === "Transferred" || e.status === "Pregnancy").length,
    };
  });
}

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)", marginBottom: 20 } as CSSProperties,
  th: { position: "sticky", left: 0, background: "#fffdf9", padding: "10px 12px 10px 0", textAlign: "left", fontSize: 13, fontWeight: 700, color: "#6f6457", verticalAlign: "top", minWidth: 118 } as CSSProperties,
  td: { padding: "10px 10px", fontSize: 15, color: "#33291f", verticalAlign: "top", minWidth: 110, borderLeft: "1px solid rgba(125,129,93,0.12)" } as CSSProperties,
};

const dash = <span style={{ color: "#b3a896" }}>–</span>;
const show = (n: number | null) => (n === null ? dash : n);

/** A bar under a number, scaled against the best round, so differences are easy to see at a glance. */
function Bar({ value, max }: { value: number | null; max: number }) {
  if (value === null || max <= 0) return null;
  return (
    <span aria-hidden="true" style={{ display: "block", height: 5, marginTop: 5, borderRadius: 999, background: "rgba(125,129,93,0.15)" }}>
      <span style={{ display: "block", height: "100%", width: `${Math.max(6, (value / max) * 100)}%`, borderRadius: 999, background: "#8f9b5d" }} />
    </span>
  );
}

/** Only worth showing once there are two egg collections, or a round in the embryo bank. */
function worthShowing(): boolean {
  const collections = readArray("ivf-appointments").filter((a) => COLLECTION_MATCH.test(str(a.type))).length;
  const bankRounds = readArray("ivf-embryo-bank").some((e) => Number(e.roundNumber) > 0);
  return collections >= 2 || bankRounds;
}

const OPEN_KEY = "ui-compare-rounds-open";

export default function CycleComparison() {
  const [rounds] = useState(buildRounds);
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  if (!worthShowing() || rounds.length === 0) return null;
  const toggle = () => {
    setOpen((v) => {
      try {
        localStorage.setItem(OPEN_KEY, v ? "0" : "1");
      } catch {
        /* fine */
      }
      return !v;
    });
  };

  const header = (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-controls="compare-body"
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: 0, border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
    >
      <span aria-hidden="true" style={{ width: 42, height: 42, flex: "0 0 42px", borderRadius: 14, background: "#eef0e3", display: "grid", placeItems: "center" }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6c7150" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 20V11M12 20V5M19 20v-7" />
        </svg>
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span id="compare-title" style={{ display: "block", fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.2rem", color: "#33291f" }}>
          {rounds.length > 1 ? "Compare your rounds" : "Your round at a glance"}
        </span>
        <span style={{ display: "block", fontSize: 13.5, color: "#6f6457" }}>
          {rounds.length > 1 ? `${rounds.length} rounds side by side` : "Eggs, embryos and medication"}
        </span>
      </span>
      <span aria-hidden="true" style={{ color: "#776a5a", fontSize: 22, transform: open ? "rotate(90deg)" : "none", transition: "transform 0.2s" }}>›</span>
    </button>
  );

  if (!open) {
    return (
      <section style={{ ...S.card, padding: 14 }} aria-labelledby="compare-title">
        {header}
      </section>
    );
  }

  const maxOf = (pick: (r: Round) => number | null) => Math.max(0, ...rounds.map((r) => pick(r) ?? 0));
  const rows: { label: string; hint?: string; cell: (r: Round) => ReactNode; pick?: (r: Round) => number | null }[] = [
    { label: "Egg collection", cell: (r) => nice(r.collected) },
    {
      label: "Follicles at last scan",
      cell: (r) => (r.follicles === null ? dash : <>{r.follicles}{r.bigFollicles ? <span style={{ display: "block", fontSize: 12.5, color: "#6f6457" }}>{r.bigFollicles} at 16mm+</span> : null}</>),
      pick: (r) => r.follicles,
    },
    { label: "Eggs collected", cell: (r) => show(r.eggs), pick: (r) => r.eggs },
    { label: "Mature eggs", cell: (r) => show(r.mature), pick: (r) => r.mature },
    { label: "Fertilised", cell: (r) => show(r.fertilised), pick: (r) => r.fertilised },
    { label: "Blastocysts", cell: (r) => show(r.blasts), pick: (r) => r.blasts },
    { label: "Embryos in your bank", cell: (r) => (r.embryos ? `${r.embryos}${r.frozen ? ` (${r.frozen} frozen)` : ""}` : dash) },
    { label: "Transferred", cell: (r) => (r.embryos ? r.transferred : dash) },
    {
      label: "Medication",
      cell: (r) =>
        r.meds.length ? (
          <ul style={{ margin: 0, padding: 0, listStyle: "none", fontSize: 13.5, lineHeight: 1.45 }}>
            {r.meds.map((m) => <li key={m}>{m}</li>)}
          </ul>
        ) : dash,
    },
  ];

  return (
    <section style={S.card} aria-labelledby="compare-title">
      {header}
      <p id="compare-body" style={{ margin: "12px 0 12px", fontSize: 14, lineHeight: 1.5, color: "#6f6457" }}>
        {rounds.length > 1
          ? "Side by side, from what you've saved. Every round is different, and numbers are only part of the story."
          : "When you've had more than one round, they'll show here side by side."}
      </p>
      <div style={{ overflowX: "auto", margin: "0 -18px", padding: "0 18px" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <td style={{ ...S.th, paddingTop: 0 }} />
              {rounds.map((r) => (
                <th key={r.number} scope="col" style={{ ...S.td, paddingTop: 0, textAlign: "left", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.1rem", color: "#5f6447" }}>
                  Round {r.number}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const max = row.pick ? maxOf(row.pick) : 0;
              return (
                <tr key={row.label} style={{ borderTop: "1px solid rgba(125,129,93,0.12)" }}>
                  <th scope="row" style={S.th}>{row.label}</th>
                  {rounds.map((r) => (
                    <td key={r.number} style={S.td}>
                      {row.cell(r)}
                      {row.pick && rounds.length > 1 && <Bar value={row.pick(r)} max={max} />}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p style={{ margin: "12px 0 0", fontSize: 12.5, lineHeight: 1.5, color: "#8a7a68" }}>
        Egg numbers come from your egg collection appointments, follicles from your scan results, and medication from what was active in the three weeks before collection.
      </p>
    </section>
  );
}
