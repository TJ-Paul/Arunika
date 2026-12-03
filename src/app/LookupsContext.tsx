import { createContext, useContext, type ReactNode } from 'react';
import type { DiagnosticTest, Hospital, Specialty } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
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
    specialtyName: (id) => specialtyById.get(id)?.name ?? id,
    testName: (id) => testById.get(id)?.name ?? id,
    hospital: (id) => hospitalById.get(id),
  };
}

export function LookupsProvider({ children }: { children: ReactNode }) {
  const { data, error } = useAsync(loadLookups, []);
  if (error) return <p className="error">Failed to load app data: {error.message}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  return <LookupsContext.Provider value={data}>{children}</LookupsContext.Provider>;
}

export function useLookups(): Lookups {
  const ctx = useContext(LookupsContext);
  if (!ctx) throw new Error('useLookups must be used inside <LookupsProvider>');
  return ctx;
}
