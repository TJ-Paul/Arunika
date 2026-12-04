import type { KeyValueStore } from './repositories/local/storage';

/**
 * Where each person keeps their buttons: which services sit in the bar and
 * which on Home, in order. Saved per person (or "guest") on this device.
 */
export interface SavedLayout {
  bar: string[];
  home: string[];
}

export function createHomeLayoutService(store: KeyValueStore) {
  const key = (ownerId: string) => `layout:${ownerId}`;
  return {
    get: (ownerId: string): SavedLayout | undefined => store.read<SavedLayout | undefined>(key(ownerId), undefined),
    save: (ownerId: string, layout: SavedLayout) => store.write(key(ownerId), layout),
    reset: (ownerId: string) => store.write(key(ownerId), undefined),
  };
}

export type HomeLayoutService = ReturnType<typeof createHomeLayoutService>;
