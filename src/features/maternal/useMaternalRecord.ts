import { useState } from 'react';
import { useProfile } from '@/app/ProfileContext';
import type { MaternalRecord } from '@/domain/maternal/types';
import { useAsync } from '@/hooks/useAsync';
import { localizeMessage } from '@/i18n/serviceMessages';
import { services } from '@/services/container';
import { MaternalValidationError } from '@/services/maternalService';

/**
 * Loads the current patient's mother & newborn record and wraps writes so
 * pages get the fresh record back and a readable error message on failure.
 */
export function useMaternalRecord() {
  const { profile } = useProfile();
  const state = useAsync(async () => (profile ? services.maternal.load(profile.id) : undefined), [profile?.id]);
  const [error, setError] = useState<string>();

  /** Runs a write; returns true on success. */
  async function run(write: (patientId: string) => Promise<MaternalRecord>): Promise<boolean> {
    if (!profile) return false;
    setError(undefined);
    try {
      await write(profile.id);
      state.reload();
      return true;
    } catch (e) {
      // Service messages are English; show them in the current UI language.
      setError(
        localizeMessage(e instanceof MaternalValidationError ? e.message : 'Something went wrong. Please try again.'),
      );
      return false;
    }
  }

  return { profile, record: state.data, loading: state.loading, error, run };
}
