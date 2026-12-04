import { EMPTY_HEALTH_RECORD, type HealthRecord } from '@/domain/health/types';
import type { HealthRepository } from '../contracts';
import type { KeyValueStore } from './storage';

const keyFor = (patientId: string) => `health:${patientId}`;

export function createLocalHealthRepository(store: KeyValueStore): HealthRepository {
  return {
    load: async (patientId) => ({
      ...EMPTY_HEALTH_RECORD,
      ...store.read<Partial<HealthRecord>>(keyFor(patientId), {}),
    }),
    save: async (patientId, record) => store.write(keyFor(patientId), record),
  };
}
