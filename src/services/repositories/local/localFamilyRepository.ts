import type { FamilyLink } from '@/domain/family/family';
import type { FamilyRepository } from '../contracts';
import type { KeyValueStore } from './storage';

const KEY = 'family';

export function createLocalFamilyRepository(store: KeyValueStore): FamilyRepository {
  return {
    list: async () => store.read<FamilyLink[]>(KEY, []),
    saveAll: async (links) => store.write(KEY, links),
  };
}
