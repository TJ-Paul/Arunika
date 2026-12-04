/**
 * DEMO sign-in for showcasing: checks a mobile number + password against the
 * hard-coded accounts in data/seed/demoAccounts.ts and accounts created on
 * this device. Patients become the "current profile" (so every patient page
 * shows their data); doctors get a doctor session; guests browse without an
 * account. Everything stays on this device. No real security — prototype only.
 */
import { DEMO_DOCTORS, DEMO_PATIENT_ACCOUNTS, type DemoDoctor } from '@/data/seed/demoAccounts';
import type { Gender, ID, PatientProfile } from '@/domain/types';
import { newId } from '@/lib/id';
import type { ProfileRepository } from './repositories/contracts';
import type { KeyValueStore } from './repositories/local/storage';

const SESSION_KEY = 'session';
const ACCOUNTS_KEY = 'accounts';

/** An account created on this device (password kept in plain text: demo only). */
interface LocalAccount {
  phone: string;
  password: string;
  profile: PatientProfile;
}

export type Session = { role: 'patient'; patientId: ID } | { role: 'doctor'; doctorId: ID } | { role: 'guest' } | null;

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
  const accounts = () => deps.store.read<LocalAccount[]>(ACCOUNTS_KEY, []);

  async function signInPatient(profile: PatientProfile) {
    await deps.profiles.save(profile);
    const session = { role: 'patient' as const, patientId: profile.id };
    deps.store.write(SESSION_KEY, session);
    return session;
  }

  const taken = (phone: string) =>
    DEMO_PATIENT_ACCOUNTS.some((a) => a.phone === phone) ||
    DEMO_DOCTORS.some((d) => d.phone === phone) ||
    accounts().some((a) => a.phone === phone);

  return {
    getSession: (): Session => deps.store.read<Session>(SESSION_KEY, null),

    doctor: (id: ID): DemoDoctor | undefined => DEMO_DOCTORS.find((d) => d.id === id),

    /** Every patient account on this device (demo + created here). */
    patients: (): PatientProfile[] => [...deps.samplePatients(), ...accounts().map((a) => a.profile)],

    /** A patient account by mobile number (used to connect family). */
    patientByPhone(phone: string): PatientProfile | undefined {
      const p = normalise(phone);
      const demo = DEMO_PATIENT_ACCOUNTS.find((a) => a.phone === p);
      if (demo) return deps.samplePatients().find((s) => s.id === demo.patientId);
      return accounts().find((a) => a.phone === p)?.profile;
    },

    /** Signs in a demo patient or doctor. Same error for a wrong number or password. */
    async login(phone: string, password: string): Promise<{ role: 'patient' | 'doctor' }> {
      const p = normalise(phone);
      const patient = DEMO_PATIENT_ACCOUNTS.find((a) => a.phone === p && a.password === password);
      if (patient) {
        const profile = deps.samplePatients().find((s) => s.id === patient.patientId);
        if (!profile) throw new AuthError('That mobile number and password don’t match.');
        return signInPatient(profile);
      }
      const own = accounts().find((a) => a.phone === p && a.password === password);
      if (own) return signInPatient(own.profile);
      const doctor = DEMO_DOCTORS.find((d) => d.phone === p && d.password === password);
      if (doctor) {
        await deps.profiles.clear();
        const session = { role: 'doctor' as const, doctorId: doctor.id };
        deps.store.write(SESSION_KEY, session);
        return session;
      }
      throw new AuthError('That mobile number and password don’t match.');
    },

    /** Creates a patient account on this device and signs in. */
    async register(input: { name: string; phone: string; password: string; gender?: Gender }) {
      const phone = normalise(input.phone);
      if (input.name.trim().length < 2) throw new AuthError('Please enter your name.');
      if (!/^01[3-9]\d{8}$/.test(phone)) throw new AuthError('Enter a valid Bangladeshi mobile number.');
      if (input.password.length < 4) throw new AuthError('Use a password of at least 4 characters.');
      if (taken(phone)) throw new AuthError('An account with this mobile number already exists. Sign in instead.');
      const profile: PatientProfile = { id: newId('pt'), name: input.name.trim(), phone, gender: input.gender };
      deps.store.write(ACCOUNTS_KEY, [...accounts(), { phone, password: input.password, profile }]);
      return signInPatient(profile);
    },

    /** Keeps a device-created account's saved profile in step with edits. */
    updateAccountProfile(profile: PatientProfile) {
      const list = accounts();
      if (!list.some((a) => a.profile.id === profile.id)) return;
      deps.store.write(
        ACCOUNTS_KEY,
        list.map((a) => (a.profile.id === profile.id ? { ...a, profile } : a)),
      );
    },

    /** Browse without an account (patient features ask to sign in). */
    async continueAsGuest() {
      await deps.profiles.clear();
      const session = { role: 'guest' as const };
      deps.store.write(SESSION_KEY, session);
      return session;
    },

    async logout() {
      await deps.profiles.clear();
      deps.store.write(SESSION_KEY, null);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
