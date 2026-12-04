/**
 * Pre-loads the five sample patients (see data/seed/samplePatients.ts) so
 * every feature has data on first open, and lets the user switch between
 * them or reset them to fresh dates. Prototype only: goes away with real accounts.
 */
import { buildSampleFamily, buildSamplePatients } from '@/data/seed/samplePatients';
import type { ID } from '@/domain/types';
import { today } from '@/lib/dates';
import type {
  FamilyRepository,
  HealthRepository,
  MaternalRepository,
  ProfileRepository,
} from './repositories/contracts';
import type { KeyValueStore } from './repositories/local/storage';

/** Bump when the sample data gains new parts, so existing devices get them. */
const SEEDED_KEY = 'samples:v7';

export function createSampleDataService(deps: {
  store: KeyValueStore;
  profiles: ProfileRepository;
  health: HealthRepository;
  maternal: MaternalRepository;
  family: FamilyRepository;
}) {
  async function writeAll() {
    for (const p of buildSamplePatients(today())) {
      await deps.health.save(p.profile.id, p.health);
      await deps.maternal.save(p.profile.id, p.maternal);
    }
    // Sample family links replace older sample links; the user's own links stay.
    const sample = buildSampleFamily();
    const own = (await deps.family.list()).filter((l) => !l.id.startsWith('fam_sample_'));
    await deps.family.saveAll([...sample, ...own]);
    deps.store.write(SEEDED_KEY, today());
  }

  return {
    /** Sample patients as of today (profile + one-line summary). */
    list: () => buildSamplePatients(today()).map(({ profile, summary }) => ({ profile, summary })),

    isSample: (patientId: ID) => patientId.startsWith('pt_sample_'),

    /** First run only: writes the sample records (people sign in with the demo accounts). */
    async seedIfNeeded() {
      if (deps.store.read<string | null>(SEEDED_KEY, null)) return;
      await writeAll();
    },

    /** Rewrites every sample patient's record with fresh dates (the user's own profile is untouched). */
    reset: writeAll,
  };
}
