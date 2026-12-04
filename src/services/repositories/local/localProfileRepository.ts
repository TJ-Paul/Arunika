import type { PatientProfile } from '@/domain/types';
import type { ProfileRepository } from '../contracts';
import type { KeyValueStore } from './storage';

const KEY = 'profile';

/**
 * Single local patient profile. Stands in for a real account until
 * Phase B (NID-verified Digital Health Identity) introduces authentication.
 */
export function createLocalProfileRepository(store: KeyValueStore): ProfileRepository {
  return {
    getCurrent: async () => store.read<PatientProfile | null>(KEY, null) ?? undefined,
    async save(profile) {
      store.write(KEY, profile);
      return profile;
    },
    async clear() {
      store.write(KEY, null);
    },
  };
}
