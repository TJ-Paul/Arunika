/**
 * DEMO sign-in for showcasing: checks a mobile number + password against the
 * hard-coded accounts in data/seed/demoAccounts.ts. Patients become the
 * "current profile" (so every patient page shows their data); doctors get a
 * doctor session instead. No real security — prototype only.
 */
import { DEMO_DOCTORS, DEMO_PATIENT_ACCOUNTS, type DemoDoctor } from '@/data/seed/demoAccounts';
import type { ID, PatientProfile } from '@/domain/types';
import type { ProfileRepository } from './repositories/contracts';
import type { KeyValueStore } from './repositories/local/storage';

const SESSION_KEY = 'session';

export type Session = { role: 'patient'; patientId: ID } | { role: 'doctor'; doctorId: ID } | null;

/** Thrown for a wrong number/password; the UI translates the message. */
export class AuthError extends Error {}

/** Accepts Bangla digits (Bangla keyboards), spaces, dashes and a +88 prefix. */
const normalise = (phone: string) =>
  phone
    .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/[\s-]/g, '')
    .replace(/^\+?88/, '');

export function createAuthService(deps: {
  store: KeyValueStore;
  profiles: ProfileRepository;
  /** Sample patient profiles by id. */
  samplePatients: () => PatientProfile[];
}) {
  return {
    getSession: (): Session => deps.store.read<Session>(SESSION_KEY, null),

    doctor: (id: ID): DemoDoctor | undefined => DEMO_DOCTORS.find((d) => d.id === id),

    /** Signs in a demo patient or doctor. Same error for a wrong number or password. */
    async login(phone: string, password: string): Promise<Exclude<Session, null>> {
      const p = normalise(phone);
      const patient = DEMO_PATIENT_ACCOUNTS.find((a) => a.phone === p && a.password === password);
      if (patient) {
        const profile = deps.samplePatients().find((s) => s.id === patient.patientId);
        if (!profile) throw new AuthError('That mobile number and password don’t match.');
        await deps.profiles.save(profile);
        const session = { role: 'patient' as const, patientId: patient.patientId };
        deps.store.write(SESSION_KEY, session);
        return session;
      }
      const doctor = DEMO_DOCTORS.find((d) => d.phone === p && d.password === password);
      if (doctor) {
        await deps.profiles.clear();
        const session = { role: 'doctor' as const, doctorId: doctor.id };
        deps.store.write(SESSION_KEY, session);
        return session;
      }
      throw new AuthError('That mobile number and password don’t match.');
    },

    async logout() {
      await deps.profiles.clear();
      deps.store.write(SESSION_KEY, null);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
