import type { Appointment } from '@/domain/types';
import type { AppointmentRepository } from '../contracts';
import type { KeyValueStore } from './storage';

const KEY = 'appointments';

export function createLocalAppointmentRepository(store: KeyValueStore): AppointmentRepository {
  const all = () => store.read<Appointment[]>(KEY, []);

  return {
    async list(query = {}) {
      return all().filter(
        (a) =>
          (!query.patientId || a.patientId === query.patientId) &&
          (!query.doctorId || a.doctorId === query.doctorId) &&
          (!query.status || a.status === query.status),
      );
    },

    async create(appointment) {
      store.write(KEY, [...all(), appointment]);
      return appointment;
    },

    async updateStatus(id, status) {
      const items = all();
      const existing = items.find((a) => a.id === id);
      if (!existing) throw new Error(`Appointment ${id} not found`);
      const updated = { ...existing, status };
      store.write(
        KEY,
        items.map((a) => (a.id === id ? updated : a)),
      );
      return updated;
    },
  };
}
