import type { Appointment, Chamber, ClockTime, ID, TimeSlot } from './types';

/** Parses "HH:mm" into minutes since midnight. */
export function toMinutes(time: ClockTime): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Expands a chamber's weekly timetable into concrete slots for the next
 * `days` days, dropping slots that are in the past or already booked.
 *
 * Pure function: all inputs (including "now") are passed in, so it is easy
 * to test and can run unchanged on a server later.
 */
export function generateSlots(params: {
  doctorId: ID;
  chamber: Chamber;
  bookings: Appointment[];
  from: Date;
  days: number;
}): TimeSlot[] {
  const { doctorId, chamber, bookings, from, days } = params;

  const taken = new Set(
    bookings
      .filter((a) => a.status === 'booked' && a.hospitalId === chamber.hospitalId)
      .map((a) => new Date(a.start).getTime()),
  );

  const slots: TimeSlot[] = [];
  for (let offset = 0; offset < days; offset++) {
    const day = new Date(from);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + offset);

    for (const window of chamber.schedule.filter((w) => w.day === day.getDay())) {
      const end = toMinutes(window.end);
      for (let t = toMinutes(window.start); t + window.slotMinutes <= end; t += window.slotMinutes) {
        const start = new Date(day);
        start.setMinutes(t);
        if (start <= from || taken.has(start.getTime())) continue;
        slots.push({
          doctorId,
          hospitalId: chamber.hospitalId,
          start: start.toISOString(),
          durationMinutes: window.slotMinutes,
        });
      }
    }
  }
  return slots;
}
