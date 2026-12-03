/**
 * Weight-for-age reference, 0–24 months, from the WHO Child Growth Standards
 * (median and −2 SD / −3 SD lines, kg), rounded to 0.1 kg at key months.
 * Values between months are linearly interpolated.
 * Verify against the official WHO tables before launch.
 */
import { daysBetween, type ISODate } from '@/lib/dates';
import type { Sex } from './types';

type Row = [month: number, minus3: number, minus2: number, median: number];

const WFA: Record<Sex, Row[]> = {
  male: [
    [0, 2.1, 2.5, 3.3],
    [1, 2.9, 3.4, 4.5],
    [2, 3.8, 4.3, 5.6],
    [3, 4.4, 5.0, 6.4],
    [4, 4.9, 5.6, 7.0],
    [5, 5.3, 6.0, 7.5],
    [6, 5.7, 6.4, 7.9],
    [9, 6.4, 7.1, 8.9],
    [12, 6.9, 7.7, 9.6],
    [18, 7.8, 8.8, 10.9],
    [24, 8.6, 9.7, 12.2],
  ],
  female: [
    [0, 2.0, 2.4, 3.2],
    [1, 2.7, 3.2, 4.2],
    [2, 3.4, 3.9, 5.1],
    [3, 4.0, 4.5, 5.8],
    [4, 4.4, 5.0, 6.4],
    [5, 4.8, 5.4, 6.9],
    [6, 5.1, 5.7, 7.3],
    [9, 5.8, 6.6, 8.2],
    [12, 6.3, 7.0, 8.9],
    [18, 7.2, 8.1, 10.2],
    [24, 8.1, 9.0, 11.5],
  ],
};

export const MAX_MONTHS = 24;

export interface ReferencePoint {
  month: number;
  minus3: number;
  minus2: number;
  median: number;
}

export function referenceAt(sex: Sex, month: number): ReferencePoint {
  const rows = WFA[sex];
  const m = Math.min(Math.max(month, 0), MAX_MONTHS);
  const upperIdx = rows.findIndex((r) => r[0] >= m);
  const upper = rows[upperIdx];
  const lower = rows[Math.max(upperIdx - 1, 0)];
  const t = upper[0] === lower[0] ? 0 : (m - lower[0]) / (upper[0] - lower[0]);
  const lerp = (i: 1 | 2 | 3) => lower[i] + (upper[i] - lower[i]) * t;
  return { month: m, minus3: lerp(1), minus2: lerp(2), median: lerp(3) };
}

/** Reference curve sampled every month, for drawing the chart. */
export const referenceCurve = (sex: Sex) => Array.from({ length: MAX_MONTHS + 1 }, (_, m) => referenceAt(sex, m));

export const ageInMonths = (dob: ISODate, on: ISODate) => daysBetween(dob, on) / 30.44;

export type WeightBand = 'normal' | 'underweight' | 'severely-underweight';

/** WHO classification: below −2 SD is underweight, below −3 SD severely underweight. */
export function weightBand(sex: Sex, months: number, weightKg: number): WeightBand {
  const ref = referenceAt(sex, months);
  if (weightKg < ref.minus3) return 'severely-underweight';
  if (weightKg < ref.minus2) return 'underweight';
  return 'normal';
}
