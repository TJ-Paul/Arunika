/**
 * Unified Appointment System: one patient account books with any listed
 * doctor at any of their chambers.
 */
import { generateSlots } from '@/domain/scheduling';
import type { Appointment, ID, TimeSlot } from '@/domain/types';
import { newId } from '@/lib/id';
import type { AppointmentRepository, DirectoryRepository } from './repositories/contracts';

export class BookingError extends Error {}

const DEFAULT_WINDOW_DAYS = 7;

export function createAppointmentService(
  directory: DirectoryRepository,
  appointments: AppointmentRepository,
  clock: () => Date = () => new Date(),
) {
  async function getAvailableSlots(
    doctorId: ID,
    options: { hospitalId?: ID; days?: number } = {},
  ): Promise<TimeSlot[]> {
    const doctor = await directory.getDoctor(doctorId);
    if (!doctor) return [];
    const bookings = await appointments.list({ doctorId, status: 'booked' });

    return doctor.chambers
      .filter((c) => !options.hospitalId || c.hospitalId === options.hospitalId)
      .flatMap((chamber) =>
        generateSlots({ doctorId, chamber, bookings, from: clock(), days: options.days ?? DEFAULT_WINDOW_DAYS }),
      )
      .sort((a, b) => a.start.localeCompare(b.start));
  }

  return {
    getAvailableSlots,

    /** Earliest open slot for a doctor, or undefined if fully booked. */
    async getNextAvailable(doctorId: ID, hospitalId?: ID): Promise<TimeSlot | undefined> {
      const [first] = await getAvailableSlots(doctorId, { hospitalId });
      return first;
    },

    async book(input: { patientId: ID; slot: TimeSlot; reason?: string }): Promise<Appointment> {
      const { patientId, slot, reason } = input;

      // Re-validate against fresh data: the slot may have been taken meanwhile.
      const open = await getAvailableSlots(slot.doctorId, { hospitalId: slot.hospitalId });
      if (!open.some((s) => s.start === slot.start)) {
        throw new BookingError('This time slot is no longer available. Please choose another.');
      }

      const mine = await appointments.list({ patientId, status: 'booked' });
      if (mine.some((a) => a.start === slot.start)) {
        throw new BookingError('You already have another appointment at this time.');
      }

      return appointments.create({
        id: newId('apt'),
        patientId,
        doctorId: slot.doctorId,
        hospitalId: slot.hospitalId,
        start: slot.start,
        durationMinutes: slot.durationMinutes,
        status: 'booked',
        reason: reason?.trim() || undefined,
        createdAt: clock().toISOString(),
      });
    },

    cancel: (appointmentId: ID) => appointments.updateStatus(appointmentId, 'cancelled'),

    async listForPatient(patientId: ID): Promise<Appointment[]> {
      const items = await appointments.list({ patientId });
      return items.sort((a, b) => b.start.localeCompare(a.start));
    },
  };
}

export type AppointmentService = ReturnType<typeof createAppointmentService>;
