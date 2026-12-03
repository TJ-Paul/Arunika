import type { CoordinatesFile, ProviderBase } from '@/domain/types';
import coordinatesJson from '@/data/seed/coordinates.json';
import type { DirectoryRepository } from '../contracts';
import { specialties } from '@/data/seed/specialties';
import { hospitals as sampleHospitals } from '@/data/seed/hospitals';
import { publicFacilities } from '@/data/seed/publicFacilities';
import { doctors as sampleDoctors } from '@/data/seed/doctors';
import { generateSampleDoctors } from '@/data/seed/generators/sampleDoctors';
import { publicDiagnosticCenters } from '@/data/seed/publicDiagnostics';
import { diagnosticCenters as sampleCenters, diagnosticTests } from '@/data/seed/diagnostics';

const coordinates = coordinatesJson as CoordinatesFile;

/** Adds the geocoded map position (from scripts/geocode.ts) to a provider's address. */
function withLocation<T extends ProviderBase>(p: T): T {
  const location = coordinates.providers[p.id];
  return location ? { ...p, address: { ...p.address, location } } : p;
}

/** Real public listings first, then fictional sample providers. */
const hospitals = [...publicFacilities, ...sampleHospitals].map(withLocation);
const diagnosticCenters = [...publicDiagnosticCenters, ...sampleCenters].map(withLocation);
/** Hand-written sample doctors + generated sample doctors for every real hospital. */
const doctors = [...sampleDoctors, ...generateSampleDoctors(publicFacilities)];

/** Read-only directory backed by the bundled seed data. */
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
    listDistrictCentres: async () => coordinates.districts,
  };
}
