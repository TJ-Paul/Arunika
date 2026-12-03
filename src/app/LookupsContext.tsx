import { createContext, useContext, type ReactNode } from 'react';
import type { DiagnosticTest, Hospital, Specialty } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/i18n/LanguageContext';
import { getLanguage } from '@/i18n/runtime';
import { services } from '@/services/container';

/**
 * Reference data needed across many screens (names for ids, filter options).
 * Loaded once at startup.
 */
interface Lookups {
  specialties: Specialty[];
  tests: DiagnosticTest[];
  /** Division → its districts (all 8 divisions, 64 districts). */
  districtsByDivision: Record<string, string[]>;
  specialtyName: (id: string) => string;
  testName: (id: string) => string;
  hospital: (id: string) => Hospital | undefined;
}

const LookupsContext = createContext<Lookups | null>(null);

async function loadLookups(): Promise<Lookups> {
  const { directory } = services;
  const [specialties, tests, hospitals, districtsByDivision] = await Promise.all([
    directory.listSpecialties(),
    directory.listDiagnosticTests(),
    directory.listHospitals(),
    directory.listLocations(),
  ]);
  const specialtyById = new Map(specialties.map((s) => [s.id, s]));
  const testById = new Map(tests.map((t) => [t.id, t]));
  const hospitalById = new Map(hospitals.map((h) => [h.id, h]));

  return {
    specialties,
    tests,
    districtsByDivision,
    // Specialty names follow the UI language (seed data has both).
    specialtyName: (id) => {
      const s = specialtyById.get(id);
      if (!s) return id;
      return getLanguage() === 'bn' ? s.nameBn : s.name;
    },
    testName: (id) => testById.get(id)?.name ?? id,
    hospital: (id) => hospitalById.get(id),
  };
}

export function LookupsProvider({ children }: { children: ReactNode }) {
  const { data, error } = useAsync(loadLookups, []);
  const { t } = useLanguage();
  if (error) return <p className="error">{t('common.loadFailed', { message: error.message })}</p>;
  if (!data) return <p className="muted">{t('common.loading')}</p>;
  return <LookupsContext.Provider value={data}>{children}</LookupsContext.Provider>;
}

export function useLookups(): Lookups {
  const ctx = useContext(LookupsContext);
  if (!ctx) throw new Error('useLookups must be used inside <LookupsProvider>');
  return ctx;
}
