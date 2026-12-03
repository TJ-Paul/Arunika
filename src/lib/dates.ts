/**
 * Calendar-date helpers. Dates are "YYYY-MM-DD" strings in local time, which
 * avoids timezone surprises (a due date must not shift by a day).
 */
import { locale } from '@/i18n/runtime';

export type ISODate = string;

const MS_PER_DAY = 86_400_000;

export function parseDate(d: ISODate): Date {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day);
}

export function toISODate(d: Date): ISODate {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const today = (): ISODate => toISODate(new Date());

export function addDays(d: ISODate, days: number): ISODate {
  const date = parseDate(d);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Whole days from `a` to `b` (negative if b is before a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / MS_PER_DAY);
}

/** "3 Dec 2026" / "৩ ডিসে, ২০২৬" — follows the current UI language. */
export const formatDate = (d: ISODate) =>
  parseDate(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
