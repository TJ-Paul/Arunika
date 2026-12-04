import { useEffect, useState } from 'react';
import { useUndo } from '@/components/Undo';
import { useProfile } from '@/app/ProfileContext';
import type { HealthRecord } from '@/domain/health/types';
import { useAsync } from '@/hooks/useAsync';
import { localizeMessage } from '@/i18n/serviceMessages';
import { services } from '@/services/container';
import { HealthValidationError } from '@/services/healthService';

/**
 * Loads the current patient's health record and wraps writes so pages get the
 * fresh record back and a readable (translated) error on failure. On first
 * use it copies the profile's free-text allergies and conditions in.
 */
export function useHealthRecord() {
  const { profile } = useProfile();
  const state = useAsync(async () => {
    if (!profile) return undefined;
    const record = await services.health.load(profile.id);
    return record.importedFromProfile ? record : services.health.importFromProfile(profile);
  }, [profile?.id]);
  const [error, setError] = useState<string>();
  const offerUndo = useUndo();

  // Clear a stale error when the patient changes.
  useEffect(() => setError(undefined), [profile?.id]);

  /** Runs a write; returns true on success. */
  async function run(write: (patientId: string) => Promise<HealthRecord>): Promise<boolean> {
    if (!profile) return false;
    setError(undefined);
    try {
      await write(profile.id);
      state.reload();
      return true;
    } catch (e) {
      setError(localizeMessage(e instanceof HealthValidationError ? e.message : 'Something went wrong. Please try again.'));
      return false;
    }
  }

  /** Runs a delete and offers Undo, which puts the previous record back. */
  async function remove(write: (patientId: string) => Promise<HealthRecord>): Promise<boolean> {
    const before = state.data;
    const ok = await run(write);
    if (ok && before && profile) {
      const id = profile.id;
      offerUndo(async () => {
        await services.health.restore(id, before);
        state.reload();
      });
    }
    return ok;
  }

  return { profile, record: state.data, remove, error, setError, run };
}

/** Parses an optional number field; empty → undefined, junk → NaN (the service rejects it). */
export const optNumber = (s: string) => (s.trim() === '' ? undefined : Number(s));
