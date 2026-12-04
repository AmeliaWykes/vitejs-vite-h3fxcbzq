/**
 * Working out when ovulation most likely happened, from LH tests and basal body temperature.
 *
 * - LH: ovulation usually follows the start of the LH surge by about 24–36 hours, so the
 *   likely day is the day after the first positive test in a run.
 * - Temperature: progesterone after ovulation raises the resting temperature, so ovulation is
 *   usually the day before the first raised reading. A rise counts once three readings in a
 *   row are each higher than the six before them ("three over six").
 * When both are there and agree, we say so; otherwise we say which one the guess comes from.
 */

type Log = { bbt?: string; bbtUnit?: string; ovulationTest?: string } | undefined;

export type TempShift = { firstHigh: string; confirmed: string };

export type OvulationEstimate = {
  /** The single most likely day. */
  date: string;
  /** Days around it that are also possible (inclusive). */
  from: string;
  to: string;
  basis: 'both' | 'lh' | 'temp';
  /** First positive LH test of the surge, if any. */
  lhDate?: string;
  /** Day the temperature rise was confirmed, if any. */
  riseConfirmed?: string;
  /** LH positive but no temperature rise yet (only while it could still come). */
  awaitingTemp: boolean;
};

const DAY = 86400000;
const toMs = (k: string) => Date.parse(`${k}T12:00:00`);
export const shiftDay = (k: string, n: number) => {
  const d = new Date(toMs(k) + n * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const gap = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY);
const isKey = (k: string) => /^\d{4}-\d{2}-\d{2}$/.test(k);

/** Every confirmed temperature rise: where it started and the day it was confirmed. */
export function bbtShifts(logs: Record<string, Log>): TempShift[] {
  const all = Object.entries(logs)
    .filter(([k]) => isKey(k))
    .flatMap(([date, l]) => {
      const v = l?.bbt ? Number(String(l.bbt).trim().replace(',', '.')) : NaN;
      return Number.isFinite(v) ? [{ date, v, unit: l?.bbtUnit === 'F' ? 'F' : 'C' }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const out: TempShift[] = [];
  let last = -99;
  for (let i = 8; i < all.length; i++) {
    const low = all.slice(i - 8, i - 2);
    const high = all.slice(i - 2, i + 1);
    if (new Set([...low, ...high].map((r) => r.unit)).size > 1) continue;
    if (gap(low[0].date, high[2].date) > 14) continue;
    const cover = Math.max(...low.map((r) => r.v));
    if (high.every((r) => r.v > cover) && i - last > 10) {
      out.push({ firstHigh: high[0].date, confirmed: high[2].date });
      last = i;
    }
  }
  return out;
}

/** First day of each run of positive LH tests. */
export function lhSurges(logs: Record<string, Log>): string[] {
  const pos = Object.entries(logs)
    .filter(([k, l]) => isKey(k) && String(l?.ovulationTest ?? '').trim().toLowerCase() === 'positive')
    .map(([k]) => k)
    .sort();
  return pos.filter((k, i) => i === 0 || gap(pos[i - 1], k) > 3);
}

/** Every ovulation we can estimate, oldest first. */
export function ovulationEstimates(logs: Record<string, Log>, today: string): OvulationEstimate[] {
  const shifts = bbtShifts(logs);
  const surges = lhSurges(logs);
  const used = new Set<TempShift>();
  const out: OvulationEstimate[] = [];

  for (const lh of surges) {
    // A rise that starts 0–5 days after the surge belongs to it.
    const shift = shifts.find((s) => !used.has(s) && gap(lh, s.firstHigh) >= 0 && gap(lh, s.firstHigh) <= 5);
    if (shift) {
      used.add(shift);
      const tempDay = shiftDay(shift.firstHigh, -1);
      const g = gap(lh, tempDay);
      // If temperature points to the day of, or 1–2 days after, the surge, trust it; otherwise use LH + 1.
      const date = g >= 0 && g <= 2 ? tempDay : shiftDay(lh, 1);
      out.push({
        date,
        from: g >= 0 && g <= 2 ? (tempDay < shiftDay(lh, 1) ? tempDay : shiftDay(lh, 1)) : shiftDay(lh, 1),
        to: g >= 0 && g <= 2 ? (tempDay > shiftDay(lh, 1) ? tempDay : shiftDay(lh, 1)) : shiftDay(lh, 2),
        basis: 'both',
        lhDate: lh,
        riseConfirmed: shift.confirmed,
        awaitingTemp: false,
      });
    } else {
      out.push({
        date: shiftDay(lh, 1),
        from: shiftDay(lh, 1),
        to: shiftDay(lh, 2),
        basis: 'lh',
        lhDate: lh,
        awaitingTemp: gap(lh, today) <= 8,
      });
    }
  }
  for (const s of shifts) {
    if (used.has(s)) continue;
    out.push({
      date: shiftDay(s.firstHigh, -1),
      from: shiftDay(s.firstHigh, -2),
      to: shiftDay(s.firstHigh, -1),
      basis: 'temp',
      riseConfirmed: s.confirmed,
      awaitingTemp: false,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function readCycleLogs(): Record<string, Log> {
  try {
    const v = JSON.parse(localStorage.getItem('ivf-cycle-logs') || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function niceDay(k: string, withWeekday = true): string {
  return new Date(toMs(k)).toLocaleDateString('en-GB', withWeekday ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });
}

/** One plain sentence about how sure we are. */
export function basisText(e: OvulationEstimate): string {
  if (e.basis === 'both') return `Your positive LH test (${niceDay(e.lhDate!, false)}) and your temperature rise both point to this.`;
  if (e.basis === 'lh')
    return e.awaitingTemp
      ? `Based on your positive LH test on ${niceDay(e.lhDate!, false)}. If you're taking your temperature, a rise over the next few days will help confirm it.`
      : `Based on your positive LH test on ${niceDay(e.lhDate!, false)}. There wasn't a temperature rise to confirm it.`;
  return 'Based on your temperature rise. Adding LH tests next cycle will help narrow it down.';
}
