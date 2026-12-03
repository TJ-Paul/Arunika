/**
 * Decorative illustrations (pure SVG, no images to download).
 * Motif: a rising sun (Arunika = dawn) stitched like a nakshi kantha quilt,
 * with a mother holding her baby. Colours come from the CSS design tokens.
 */
import type { ReactNode } from 'react';

/** Hero art: mother and baby in front of a stitched sunrise over green fields. */
export function DawnMotherArt() {
  return (
    <svg className="dawn-art" viewBox="0 0 320 240" aria-hidden="true">
      {/* Sun with kantha-stitch rings */}
      <circle cx="190" cy="178" r="104" fill="var(--sun-3)" />
      <circle cx="190" cy="178" r="78" fill="var(--sun-2)" />
      <circle cx="190" cy="178" r="54" fill="var(--sun-1)" />
      <circle
        cx="190"
        cy="178"
        r="91"
        fill="none"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="1.6"
        strokeDasharray="4 6"
      />
      <circle
        cx="190"
        cy="178"
        r="66"
        fill="none"
        stroke="#fff"
        strokeOpacity=".6"
        strokeWidth="1.6"
        strokeDasharray="4 6"
      />

      {/* Rolling fields */}
      <path d="M0 200 C60 176 120 196 180 186 S290 168 320 180 V240 H0z" fill="var(--field-2)" />
      <path d="M0 218 C70 200 140 222 210 210 S300 200 320 206 V240 H0z" fill="var(--field-1)" />
      <path
        d="M0 228 C70 212 140 232 210 220 S300 212 320 216"
        fill="none"
        stroke="#fff"
        strokeOpacity=".35"
        strokeWidth="1.5"
        strokeDasharray="5 6"
      />

      {/* Mother: sari silhouette with a stitched border, holding a baby */}
      <g transform="translate(150 70)">
        <path d="M40 30 C14 34 4 70 6 132 H86 C88 84 76 40 52 30z" fill="var(--sari)" />
        <path d="M8 120 C30 112 62 112 86 120" fill="none" stroke="var(--sun-1)" strokeWidth="5" />
        <path
          d="M10 110 C30 103 62 103 84 110"
          fill="none"
          stroke="#fff"
          strokeOpacity=".7"
          strokeWidth="1.4"
          strokeDasharray="3 4"
        />
        {/* Head and anchal (sari over the head) */}
        <path d="M24 26 C24 6 66 4 66 28 C66 44 58 50 46 50 C34 50 24 42 24 26z" fill="var(--sari-dark)" />
        <circle cx="46" cy="27" r="13" fill="var(--skin)" />
        {/* Baby bundle */}
        <path d="M18 72 C26 58 62 58 72 70 C78 82 64 94 44 94 C26 94 12 86 18 72z" fill="var(--wrap)" />
        <circle cx="62" cy="70" r="9" fill="var(--skin)" />
        {/* Arm */}
        <path
          d="M14 82 C26 96 56 98 74 84"
          fill="none"
          stroke="var(--sari-dark)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>

      {/* Two birds */}
      <path d="M70 70 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="var(--bird)" strokeWidth="2" strokeLinecap="round" />
      <path d="M100 48 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="var(--bird)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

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
