/** Recurring check-ups: when the next one is due and how urgent it is. */
import { daysBetween, parseDate, toISODate, type ISODate } from '@/lib/dates';
import type { RecurringCheckup } from './types';

/** Adds whole months, keeping the day where possible (31 Jan + 1 month → 28/29 Feb). */
export function addMonths(d: ISODate, months: number): ISODate {
  const date = parseDate(d);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toISODate(date);
}

export const nextDue = (c: RecurringCheckup): ISODate => (c.lastDone ? addMonths(c.lastDone, c.intervalMonths) : c.startOn);

export type CheckupStatus = 'overdue' | 'due-soon' | 'upcoming';

/** "Due soon" means within the next 14 days. */
export const DUE_SOON_DAYS = 14;

export function checkupStatus(c: RecurringCheckup, on: ISODate): { due: ISODate; days: number; status: CheckupStatus } {
  const due = nextDue(c);
  const days = daysBetween(on, due);
  const status: CheckupStatus = days < 0 ? 'overdue' : days <= DUE_SOON_DAYS ? 'due-soon' : 'upcoming';
  return { due, days, status };
}

/** Check-ups sorted by due date, the most urgent first. */
export const sortByDue = (checkups: RecurringCheckup[]) =>
  [...checkups].sort((a, b) => nextDue(a).localeCompare(nextDue(b)));

/**
 * Common routines a patient can add with one tap. `key` is the i18n suffix;
 * `specialtyId` / `searchHint` open the doctor list already filtered.
 */
export const CHECKUP_PRESETS: { key: string; intervalMonths: number; specialtyId?: string; searchHint?: string }[] = [
  { key: 'eye', intervalMonths: 6, searchHint: 'eye' },
  { key: 'dental', intervalMonths: 6, searchHint: 'dental' },
  { key: 'bp', intervalMonths: 3, specialtyId: 'medicine' },
  { key: 'diabetes', intervalMonths: 3, specialtyId: 'endocrinology' },
  { key: 'thyroid', intervalMonths: 6, specialtyId: 'endocrinology' },
  { key: 'general', intervalMonths: 12, specialtyId: 'medicine' },
  { key: 'cholesterol', intervalMonths: 12, specialtyId: 'cardiology' },
  { key: 'heart', intervalMonths: 12, specialtyId: 'cardiology' },
  { key: 'kidney', intervalMonths: 12, specialtyId: 'nephrology' },
  { key: 'blood', intervalMonths: 12, specialtyId: 'medicine' },
  { key: 'urine', intervalMonths: 12, specialtyId: 'medicine' },
  { key: 'liver', intervalMonths: 12, specialtyId: 'medicine' },
  { key: 'diabeticFoot', intervalMonths: 12, specialtyId: 'endocrinology' },
  { key: 'diabeticEye', intervalMonths: 12, searchHint: 'eye' },
  { key: 'hearing', intervalMonths: 12, specialtyId: 'ent' },
  { key: 'skin', intervalMonths: 12, specialtyId: 'dermatology' },
  { key: 'cervical', intervalMonths: 36, specialtyId: 'gynae' },
  { key: 'breast', intervalMonths: 12, specialtyId: 'gynae' },
  { key: 'bone', intervalMonths: 24, specialtyId: 'orthopaedics' },
  { key: 'chest', intervalMonths: 12, specialtyId: 'medicine' },
  { key: 'mental', intervalMonths: 6, specialtyId: 'psychiatry' },
  { key: 'child', intervalMonths: 6, specialtyId: 'paediatrics' },
];
