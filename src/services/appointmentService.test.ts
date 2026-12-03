import { beforeEach, describe, expect, it } from 'vitest';
import { BookingError, createAppointmentService } from './appointmentService';
import { createLocalAppointmentRepository } from './repositories/local/localAppointmentRepository';
import { createSeedDirectoryRepository } from './repositories/local/seedDirectoryRepository';
import type { KeyValueStore } from './repositories/local/storage';

function memoryStore(): KeyValueStore {
  const m = new Map<string, unknown>();
  return { read: (k, f) => (m.has(k) ? (m.get(k) as never) : f), write: (k, v) => void m.set(k, v) };
}

// Saturday 2026-12-05, 08:00 local — Dr. Rahman sits at Dhaka Central Sat–Thu.
const NOW = new Date(2026, 11, 5, 8, 0);

describe('appointmentService', () => {
  let service: ReturnType<typeof createAppointmentService>;

  beforeEach(() => {
    service = createAppointmentService(
      createSeedDirectoryRepository(),
      createLocalAppointmentRepository(memoryStore()),
      () => NOW,
    );
  });

  it('books a free slot and removes it from availability', async () => {
    const [slot] = await service.getAvailableSlots('d-rahman', { hospitalId: 'h-dhaka-central' });
    const apt = await service.book({ patientId: 'p1', slot });

    expect(apt.status).toBe('booked');
    const after = await service.getAvailableSlots('d-rahman', { hospitalId: 'h-dhaka-central' });
    expect(after.some((s) => s.start === slot.start)).toBe(false);
  });

  it('rejects double-booking the same slot', async () => {
    const [slot] = await service.getAvailableSlots('d-rahman');
    await service.book({ patientId: 'p1', slot });
    await expect(service.book({ patientId: 'p2', slot })).rejects.toBeInstanceOf(BookingError);
  });

  it('frees the slot again after cancellation', async () => {
    const [slot] = await service.getAvailableSlots('d-rahman');
    const apt = await service.book({ patientId: 'p1', slot });
    await service.cancel(apt.id);
    const after = await service.getAvailableSlots('d-rahman');
    expect(after[0].start).toBe(slot.start);
  });
});
