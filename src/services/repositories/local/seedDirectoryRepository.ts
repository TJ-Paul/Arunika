import type { DirectoryRepository } from '../contracts';
import { specialties } from '@/data/seed/specialties';
import { hospitals } from '@/data/seed/hospitals';
import { doctors } from '@/data/seed/doctors';
import { diagnosticCenters, diagnosticTests } from '@/data/seed/diagnostics';

/** Read-only directory backed by the bundled sample data. */
export function createSeedDirectoryRepository(): DirectoryRepository {
  return {
    listSpecialties: async () => specialties,
    listHospitals: async () => hospitals,
    getHospital: async (id) => hospitals.find((h) => h.id === id),
    listDoctors: async () => doctors,
    getDoctor: async (id) => doctors.find((d) => d.id === id),
    listDiagnosticTests: async () => diagnosticTests,
    listDiagnosticCenters: async () => diagnosticCenters,
    getDiagnosticCenter: async (id) => diagnosticCenters.find((c) => c.id === id),
  };
}
