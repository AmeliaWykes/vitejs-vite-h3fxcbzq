/** Small drawn icons for daily log entries, shared by the calendar and the home page. */

export function MiniHeart({ size = 9 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21s-8-5-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 16 12 21 12 21z" fill="#e58aa3" />
    </svg>
  );
}

export function MiniDrop({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c3.6 4.6 6.5 8.4 6.5 12A6.5 6.5 0 0 1 5.5 14.5C5.5 10.9 8.4 7.1 12 2.5z" fill="#d77b8f" />
      <ellipse cx="9.6" cy="14" rx="1.6" ry="2.4" fill="#f6d3dc" />
    </svg>
  );
}

export function MiniShield({ size = 9 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5 4 5.5v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10v-6z" fill="#8fa9c4" />
      <path d="M8.5 12l2.4 2.4 4.6-4.6" fill="none" stroke="#fffdf9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MiniTest({ result, color, size = 9 }: { result: 'Positive' | 'Negative'; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={color} />
      <path d={result === 'Positive' ? 'M12 7v10M7 12h10' : 'M7 12h10'} stroke="#fffdf9" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

