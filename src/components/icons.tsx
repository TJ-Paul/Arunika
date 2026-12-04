/**
 * Small hand-drawn-style line icons (24×24, stroke = currentColor).
 * Kept inline so the app has no icon-font dependency and works offline.
 */
import type { ReactNode } from 'react';

export type IconName =
  | 'mother'
  | 'pin'
  | 'emergency'
  | 'hospital'
  | 'doctor'
  | 'lab'
  | 'clock'
  | 'compare'
  | 'calendar'
  | 'card'
  | 'home'
  | 'menu'
  | 'heart'
  | 'family'
  | 'baby'
  | 'fitness'
  | 'pill'
  | 'doc'
  | 'mind'
  | 'bulb';

const PATHS: Record<IconName, ReactNode> = {
  family: (
    <>
      <circle cx="8" cy="6" r="2.5" />
      <circle cx="16" cy="6" r="2.5" />
      <circle cx="12" cy="13" r="2" />
      <path d="M3.5 20v-4a4.5 4.5 0 0 1 6-4.2M20.5 20v-4a4.5 4.5 0 0 0-6-4.2M9 21v-1.5a3 3 0 0 1 6 0V21" />
    </>
  ),
  baby: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9.5 11h.01M14.5 11h.01M9.5 15a3.5 3.5 0 0 0 5 0M12 4c-1 1.5-.5 3 1 3" />
    </>
  ),
  fitness: <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />,
  pill: (
    <>
      <rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)" />
      <path d="M9.5 9.5l5 5" />
    </>
  ),
  doc: <path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" />,
  mind: <path d="M12 21v-4M8 17a5 5 0 0 1-3-9 5 5 0 0 1 7-4 5 5 0 0 1 7 4 5 5 0 0 1-3 9z" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />,
  mother: (
    <>
      <circle cx="10" cy="5" r="2.5" />
      <path d="M5 21c0-6 2-10 5-10s4 2 4 4" />
      <circle cx="15.5" cy="15.5" r="3.5" />
      <path d="M14.3 15.2h.01M16.7 15.2h.01" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  emergency: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  hospital: (
    <>
      <path d="M4 21V7l8-4 8 4v14" />
      <path d="M12 8v6M9 11h6M9 21v-4h6v4" />
    </>
  ),
  doctor: (
    <>
      <path d="M6 3v5a4 4 0 0 0 8 0V3" />
      <path d="M10 12v3a5 5 0 0 0 10 0v-2" />
      <circle cx="20" cy="11" r="2" />
    </>
  ),
  lab: (
    <>
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
      <path d="M7.5 15h9" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  compare: (
    <>
      <path d="M12 3v18M5 7h14" />
      <path d="M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4M8 15h3" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16c.5-1.5 1.6-2 3-2s2.5.5 3 2M14 10h4M14 13h3" />
    </>
  ),
  home: (
    <>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10M10 20v-5h4v5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  heart: (
    <>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      <path d="M8 12h2l1-2 2 4 1-2h2" />
    </>
  ),
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
