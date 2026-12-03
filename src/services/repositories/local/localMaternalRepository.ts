import { EMPTY_MATERNAL_RECORD, type MaternalRecord } from '@/domain/maternal/types';
import type { MaternalRepository } from '../contracts';
import type { KeyValueStore } from './storage';

const keyFor = (patientId: string) => `maternal:${patientId}`;

export function createLocalMaternalRepository(store: KeyValueStore): MaternalRepository {
  return {
    load: async (patientId) => ({
      ...EMPTY_MATERNAL_RECORD,
      ...store.read<Partial<MaternalRecord>>(keyFor(patientId), {}),
    }),
    save: async (patientId, record) => store.write(keyFor(patientId), record),
  };
}
