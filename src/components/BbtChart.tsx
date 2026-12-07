import { useState, type CSSProperties } from 'react';
import { bbtRiseDates } from './LogIcons';

/** The parts of a day's log the chart needs. */
export type BbtLog = { bbt?: string; bbtUnit?: 'C' | 'F'; bbtTime?: string; bbtFactors?: string[] };

/** Basal body temperature readings, seven at a time, with arrows to look back. Used on the calendar and the home page. */
type BbtTrendChartProps = {
  dailyLogs: Record<string, BbtLog | undefined>;
  unit: 'C' | 'F';
};

function formatBbtTrendDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);

  if (!year || !month || !day) {
    return dateKey;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  }).format(new Date(year, month - 1, day));
}

export default function BbtTrendChart({
  dailyLogs,
  unit,
}: BbtTrendChartProps) {
  const WINDOW_SIZE = 7;

  const allReadings = Object.entries(dailyLogs)
    .flatMap(([date, log]) => {
      if (!log?.bbt) {
        return [];
      }

      const value = Number(log.bbt.trim().replace(',', '.'));

      if (!Number.isFinite(value)) {
        return [];
      }

      const savedUnit = log.bbtUnit === 'F' ? 'F' : 'C';

      if (savedUnit !== unit) {
        return [];
      }

      return [{ date, value, affected: Boolean(log.bbtFactors?.length), factors: log.bbtFactors ?? [], time: log.bbtTime }];
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const riseDates = bbtRiseDates(dailyLogs);
  const maxStart = Math.max(0, allReadings.length - WINDOW_SIZE);

  const [rawStart, setRawStart] = useState<number>(maxStart);

  // Keep the window valid if the data changes
  const windowStart = Math.min(rawStart, maxStart);

  const readings = allReadings.slice(windowStart, windowStart + WINDOW_SIZE);

  const canGoEarlier = windowStart > 0;
  const canGoLater = windowStart < maxStart;
  


  const goEarlier = () => {
    setRawStart((prev) => Math.max(0, Math.min(prev, maxStart) - 1));
  };

  const goLater = () => {
    setRawStart((prev) => Math.min(maxStart, Math.min(prev, maxStart) + 1));
  };

  if (allReadings.length === 0) {
    return (
      <div
        style={{
          marginTop: 14,
          padding: '18px 16px',
          border: '1px dashed rgba(125,129,93,0.3)',
          borderRadius: 20,
          background: '#fffdf9',
          color: '#766858',
          fontSize: 13,
          lineHeight: 1.5,
          textAlign: 'center',
        }}
      >
        No saved °{unit} BBT readings yet. Once you save a reading,
        it will appear here.
      </div>
    );
  }

  const width = 340;
  const height = 220;
  const paddingLeft = 40;
  const paddingRight = 16;
  const paddingTop = 22;
  const paddingBottom = 36;

  const values = readings.map((reading) => reading.value);
  const lowestValue = Math.min(...values);
  const highestValue = Math.max(...values);

  // Pick a tidy step so there are plenty of numbers up the side (about 5–9).
  const minSpan = unit === 'C' ? 0.6 : 1.2;
  const rawSpan = Math.max(highestValue - lowestValue, minSpan);
  const steps = unit === 'C' ? [0.1, 0.2, 0.25, 0.5, 1] : [0.2, 0.25, 0.5, 1, 2];
  const step = steps.find((st) => rawSpan / st <= 8) ?? steps[steps.length - 1];
  const middle = (highestValue + lowestValue) / 2;
  let chartMinimum = Math.floor((middle - rawSpan / 2 - step / 2) / step) * step;
  let chartMaximum = Math.ceil((middle + rawSpan / 2 + step / 2) / step) * step;
  if (chartMaximum - chartMinimum < step * 4) {
    chartMinimum -= step;
    chartMaximum += step;
  }
  const chartRange = chartMaximum - chartMinimum;
  const tickCount = Math.round(chartRange / step);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => Number((chartMinimum + i * step).toFixed(2)));
  const decimals = step < 0.1 ? 2 : step < 1 ? (step === 0.25 ? 2 : 1) : 0;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const yFor = (v: number) => paddingTop + ((chartMaximum - v) / chartRange) * chartHeight;

  const points = readings.map((reading, index) => {
    // Evenly spaced as if there were a full week, so a few readings sit side by side rather than stretched out.
    const x = paddingLeft + 14 + index * ((chartWidth - 28) / (WINDOW_SIZE - 1));
    return { ...reading, x, y: yFor(reading.value) };
  });

  const linePath = points.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L${points[points.length - 1].x},${height - paddingBottom} L${points[0].x},${height - paddingBottom} Z`
      : '';

  const arrowButtonStyle = (enabled: boolean): CSSProperties => ({
    width: 34,
    height: 34,
    borderRadius: '50%',
    border: '1px solid rgba(125,129,93,0.25)',
    background: '#fffdf9',
    color: enabled ? '#33291f' : '#cfc6b8',
    fontSize: 18,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: enabled ? 'pointer' : 'default',
  });

  return (
    <div style={{ marginTop: 14 }}>
      <div
        style={{
          border: '1px solid rgba(125,129,93,0.16)',
          borderRadius: 20,
          background: '#fffdf9',
          padding: '12px 8px 6px',
          overflow: 'hidden',
          boxShadow: '0 8px 24px -18px rgba(51,41,31,0.35)',
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`BBT trend in degrees ${unit}`}
          style={{ display: 'block', width: '100%', height: 'auto' }}
        >
          <defs>
            <linearGradient id="bbtArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a4a883" stopOpacity="0.35" />
              <stop offset="1" stopColor="#a4a883" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={paddingLeft}
                y1={yFor(tick)}
                x2={width - paddingRight}
                y2={yFor(tick)}
                stroke="#efe8dc"
                strokeWidth="1"
              />
              <text x={paddingLeft - 8} y={yFor(tick) + 3.5} textAnchor="end" fill="#a09382" fontSize="9.5" fontWeight="600">
                {tick.toFixed(decimals)}
              </text>
            </g>
          ))}

          <text x={paddingLeft - 8} y={paddingTop - 10} textAnchor="end" fill="#a09382" fontSize="9" fontWeight="700">
            °{unit}
          </text>

          {areaPath && <path d={areaPath} fill="url(#bbtArea)" />}
          {points.length > 1 && (
            <path d={linePath} fill="none" stroke="#7d815d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          )}

          {points.map((point, index) => {
            const above = index % 2 === 0 || point.y > height - paddingBottom - 22;
            return (
              <g key={point.date}>
                {riseDates.has(point.date) && (
                  <g transform={`translate(${point.x} ${above ? point.y - 30 : point.y - 16})`} aria-hidden="true">
                    <circle r="6.5" fill="#e7a98f" />
                    <path d="M0 3.5v-7M-3 -0.5 0 -3.5 3 -0.5" fill="none" stroke="#fffdf9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
                <circle cx={point.x} cy={point.y} r="5" fill="#fffdf9" stroke={point.affected ? '#d99a4e' : '#7d815d'} strokeWidth="2.5" strokeDasharray={point.affected ? '3 2' : undefined}>
                  <title>
                    {formatBbtTrendDate(point.date)}: {point.value}°{unit}
                    {point.time ? ` at ${point.time}` : ''}
                    {point.factors.length ? ` (${point.factors.join(', ')})` : ''}
                  </title>
                </circle>
                <text
                  x={point.x}
                  y={above ? point.y - 10 : point.y + 17}
                  textAnchor="middle"
                  fill="#33291f"
                  fontSize="9"
                  fontWeight="700"
                  style={{ paintOrder: 'stroke', stroke: '#fffdf9', strokeWidth: 3, strokeLinejoin: 'round' }}
                >
                  {point.value}
                </text>
                <text x={point.x} y={height - 20} textAnchor="middle" fill="#766858" fontSize="9" fontWeight="700">
                  {Number(point.date.slice(8, 10))}
                </text>
                <text x={point.x} y={height - 9} textAnchor="middle" fill="#a09382" fontSize="8">
                  {new Date(`${point.date}T12:00:00`).toLocaleDateString('en-GB', { month: 'short' })}
                </text>
              </g>
            );
          })}
        </svg>
        {(points.some((pt) => riseDates.has(pt.date)) || points.some((pt) => pt.affected)) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', padding: '4px 8px 6px', fontSize: 11.5, color: '#766858' }}>
            {points.some((pt) => riseDates.has(pt.date)) && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e7a98f" /><path d="M12 18V7M7.5 11.5 12 7l4.5 4.5" fill="none" stroke="#fffdf9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Rise confirmed (3 higher in a row)
              </span>
            )}
            {points.some((pt) => pt.affected) && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.2" fill="#fffdf9" stroke="#d99a4e" strokeWidth="1.6" strokeDasharray="2 1.5" /></svg>
                Something may have affected it
              </span>
            )}
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          marginTop: 10,
        }}
      >
        <button
          type="button"
          onClick={goEarlier}
          disabled={!canGoEarlier}
          aria-label="Show earlier readings"
          style={arrowButtonStyle(canGoEarlier)}
        >
          ‹
        </button>

        <span
          style={{
            fontSize: 12,
            color: '#766858',
          }}
        >
          {formatBbtTrendDate(readings[0].date)}
          {readings.length > 1
            ? ` – ${formatBbtTrendDate(readings[readings.length - 1].date)}`
            : ''}
        </span>

        <button
          type="button"
          onClick={goLater}
          disabled={!canGoLater}
          aria-label="Show later readings"
          style={arrowButtonStyle(canGoLater)}
        >
          ›
        </button>
      </div>
    </div>
  );
}
