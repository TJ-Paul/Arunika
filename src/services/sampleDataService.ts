/**
 * Pre-loads the five sample patients (see data/seed/samplePatients.ts) so
 * every feature has data on first open, and lets the user switch between
 * them or reset them to fresh dates. Prototype only: goes away with real accounts.
 */
import { buildSamplePatients } from '@/data/seed/samplePatients';
import type { ID } from '@/domain/types';
import { today } from '@/lib/dates';
import type { HealthRepository, MaternalRepository, ProfileRepository } from './repositories/contracts';
import type { KeyValueStore } from './repositories/local/storage';

const SEEDED_KEY = 'samples:v1';

export function createSampleDataService(deps: {
  store: KeyValueStore;
  profiles: ProfileRepository;
  health: HealthRepository;
  maternal: MaternalRepository;
}) {
  async function writeAll() {
    for (const p of buildSamplePatients(today())) {
      await deps.health.save(p.profile.id, p.health);
      await deps.maternal.save(p.profile.id, p.maternal);
    }
    deps.store.write(SEEDED_KEY, today());
  }

  return {
    /** Sample patients as of today (profile + one-line summary). */
    list: () => buildSamplePatients(today()).map(({ profile, summary }) => ({ profile, summary })),

    isSample: (patientId: ID) => patientId.startsWith('pt_sample_'),

    /** First run only: writes the sample records, and signs in as the first sample patient if no one is signed in. */
    async seedIfNeeded() {
      if (deps.store.read<string | null>(SEEDED_KEY, null)) return;
      await writeAll();
      if (!(await deps.profiles.getCurrent())) await deps.profiles.save(buildSamplePatients(today())[0].profile);
    },

    /** Rewrites every sample patient's record with fresh dates (the user's own profile is untouched). */
    reset: writeAll,
  };
}
