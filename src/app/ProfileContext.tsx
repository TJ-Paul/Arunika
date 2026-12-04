import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { PatientProfile } from '@/domain/types';
import { services } from '@/services/container';

/**
 * The signed-in patient. For now it's a local profile; Phase B replaces this
 * with an NID-verified account without changing the consumers of this hook.
 */
interface ProfileState {
  profile: PatientProfile | undefined;
  saveProfile: (profile: PatientProfile) => Promise<void>;
}

const ProfileContext = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<PatientProfile>();

  useEffect(() => {
    // Prototype: pre-load the sample patients on first open, then read who is signed in.
    services.samples
      .seedIfNeeded()
      .then(() => services.profile.getCurrent())
      .then(setProfile);
  }, []);

  const saveProfile = async (next: PatientProfile) => {
    setProfile(await services.profile.save(next));
  };

  return <ProfileContext.Provider value={{ profile, saveProfile }}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileState {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
