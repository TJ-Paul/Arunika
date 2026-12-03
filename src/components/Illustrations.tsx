/**
 * Small decorative SVG pieces. Colours come from the CSS design tokens.
 */
import type { ReactNode } from 'react';

/** Circular progress ring, e.g. weeks of pregnancy out of 40. */
export function ProgressRing({ value, max, children }: { value: number; max: number; children?: ReactNode }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div className="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--ring-track)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r + 7}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform="rotate(-90 60 60)"
        />
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--sun-1)" />
            <stop offset="1" stopColor="var(--sari)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}
