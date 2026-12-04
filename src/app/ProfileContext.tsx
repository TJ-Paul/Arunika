import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { DemoDoctor } from '@/data/seed/demoAccounts';
import type { Gender, PatientProfile } from '@/domain/types';
import { services } from '@/services/container';

/**
 * Who is signed in: a patient (their profile) or a doctor (demo sign-in for
 * now). Phase B replaces this with NID / BMDC-verified accounts without
 * changing the consumers of this hook.
 */
interface ProfileState {
  /** The signed-in patient, if a patient is signed in. */
  profile: PatientProfile | undefined;
  /** The signed-in doctor, if a doctor is signed in. */
  doctor: DemoDoctor | undefined;
  saveProfile: (profile: PatientProfile) => Promise<void>;
  /** Demo sign-in; returns the role so the caller can route. Throws AuthError. */
  login: (phone: string, password: string) => Promise<'patient' | 'doctor'>;
  logout: () => Promise<void>;
  /** Creates a patient account on this device (demo) and signs in. Throws AuthError. */
  register: (input: { name: string; phone: string; password: string; gender?: Gender }) => Promise<void>;
  /** Browsing without an account. */
  guest: boolean;
  continueAsGuest: () => Promise<void>;
  /** False until the saved sign-in has been read (avoid redirecting too early). */
  ready: boolean;
}

const ProfileContext = createContext<ProfileState | null>(null);

const currentDoctor = () => {
  const s = services.auth.getSession();
  return s?.role === 'doctor' ? services.auth.doctor(s.doctorId) : undefined;
};

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<PatientProfile>();
  const [doctor, setDoctor] = useState<DemoDoctor | undefined>(currentDoctor);
  const [ready, setReady] = useState(false);
  const [guest, setGuest] = useState(() => services.auth.getSession()?.role === 'guest');

  useEffect(() => {
    // Prototype: pre-load the sample patients' records on first open, then read who is signed in.
    services.samples
      .seedIfNeeded()
      .then(() => services.profile.getCurrent())
      .then((p) => {
        setProfile(p);
        setReady(true);
      });
  }, []);

  const saveProfile = async (next: PatientProfile) => {
    setProfile(await services.profile.save(next));
    services.auth.updateAccountProfile(next);
  };

  const login = async (phone: string, password: string) => {
    const session = await services.auth.login(phone, password);
    setProfile(await services.profile.getCurrent());
    setDoctor(currentDoctor());
    setGuest(false);
    return session.role;
  };

  const register = async (input: { name: string; phone: string; password: string; gender?: Gender }) => {
    await services.auth.register(input);
    setProfile(await services.profile.getCurrent());
    setDoctor(undefined);
    setGuest(false);
  };

  const continueAsGuest = async () => {
    await services.auth.continueAsGuest();
    setProfile(undefined);
    setDoctor(undefined);
    setGuest(true);
  };

  const logout = async () => {
    await services.auth.logout();
    setProfile(undefined);
    setDoctor(undefined);
    setGuest(false);
  };

  return (
    <ProfileContext.Provider
      value={{ profile, doctor, saveProfile, login, logout, ready, register, guest, continueAsGuest }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile(): ProfileState {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
