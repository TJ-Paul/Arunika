/** Daily medicines: today's doses and how many were taken over recent days. */
import { addDays, type ISODate } from '@/lib/dates';
import type { DoseTaken, Medication } from './types';

export const isActiveOn = (m: Medication, day: ISODate) => m.startOn <= day && (!m.endOn || m.endOn >= day);

export interface ScheduledDose {
  medication: Medication;
  time: string;
  taken: boolean;
}

/** All doses scheduled for a day, in time order. */
export function dosesFor(day: ISODate, meds: Medication[], taken: DoseTaken[]): ScheduledDose[] {
  return meds
    .filter((m) => isActiveOn(m, day))
    .flatMap((m) =>
      m.times.map((time) => ({
        medication: m,
        time,
        taken: taken.some((d) => d.medicationId === m.id && d.date === day && d.time === time),
      })),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Share of scheduled doses taken over the last `days` days up to `today`, 0–1; undefined if none were due. */
export function adherence(today: ISODate, days: number, meds: Medication[], taken: DoseTaken[]): number | undefined {
  let due = 0;
  let done = 0;
  for (let i = 0; i < days; i++) {
    const doses = dosesFor(addDays(today, -i), meds, taken);
    due += doses.length;
    done += doses.filter((d) => d.taken).length;
  }
  return due === 0 ? undefined : done / due;
}

/** "08:00" style check. */
export const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/**
 * Turns the Bangladeshi "1+0+1" notation into times
 * (morning 08:00, noon 14:00, night 21:00). Returns undefined if it isn't that notation.
 */
export function timesFromNotation(notation: string): string[] | undefined {
  const parts = notation.trim().split('+');
  if (parts.length !== 3 || parts.some((p) => !/^\d$/.test(p.trim()))) return undefined;
  const slots = ['08:00', '14:00', '21:00'];
  return slots.filter((_, i) => Number(parts[i]) > 0);
}

/** "14:05" for a Date, to compare with dose times. */
export const clockTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Today's doses whose time has passed and that are not ticked yet. */
export function missedDoses(day: ISODate, now: string, meds: Medication[], taken: DoseTaken[]): ScheduledDose[] {
  return dosesFor(day, meds, taken).filter((d) => !d.taken && d.time <= now);
}
