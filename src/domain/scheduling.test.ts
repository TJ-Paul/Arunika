import { describe, expect, it } from 'vitest';
import { generateSlots, toMinutes } from './scheduling';
import type { Appointment, Chamber } from './types';

// 2026-12-07 is a Monday.
const MONDAY_8AM = new Date(2026, 11, 7, 8, 0);

const chamber: Chamber = {
  hospitalId: 'h1',
  fee: 1000,
  schedule: [{ day: 1, start: '09:00', end: '10:00', slotMinutes: 20 }],
};

describe('toMinutes', () => {
  it('converts HH:mm to minutes', () => {
    expect(toMinutes('09:30')).toBe(570);
  });
});

describe('generateSlots', () => {
  it('expands a weekly window into fixed-length slots', () => {
    const slots = generateSlots({ doctorId: 'd1', chamber, bookings: [], from: MONDAY_8AM, days: 1 });
    expect(slots.map((s) => new Date(s.start).getHours() * 60 + new Date(s.start).getMinutes())).toEqual([
      540, 560, 580,
    ]);
  });

  it('skips booked and past slots', () => {
    const booked: Appointment = {
      id: 'a1',
      patientId: 'p1',
      doctorId: 'd1',
      hospitalId: 'h1',
      start: new Date(2026, 11, 7, 9, 20).toISOString(),
      durationMinutes: 20,
      status: 'booked',
      createdAt: MONDAY_8AM.toISOString(),
    };
    const from = new Date(2026, 11, 7, 9, 5);
    const slots = generateSlots({ doctorId: 'd1', chamber, bookings: [booked], from, days: 1 });
    expect(slots).toHaveLength(1);
    expect(new Date(slots[0].start).getMinutes()).toBe(40);
  });

  it('ignores cancelled bookings', () => {
    const cancelled = {
      id: 'a1',
      patientId: 'p1',
      doctorId: 'd1',
      hospitalId: 'h1',
      start: new Date(2026, 11, 7, 9, 0).toISOString(),
      durationMinutes: 20,
      status: 'cancelled',
      createdAt: '',
    } satisfies Appointment;
    const slots = generateSlots({ doctorId: 'd1', chamber, bookings: [cancelled], from: MONDAY_8AM, days: 1 });
    expect(slots).toHaveLength(3);
  });
});
