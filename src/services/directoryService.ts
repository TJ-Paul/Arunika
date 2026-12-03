/**
 * Directory search: hospitals, doctors and diagnostic centres.
 *
 * Filtering lives here (not in components) so it can move server-side later
 * by swapping the repository — the filter shapes become API query params.
 */
import type { DiagnosticCenter, Doctor, Hospital, HospitalKind, ID, Ownership } from '@/domain/types';
import { matchesText, uniqueSorted } from '@/lib/search';
import type { DirectoryRepository } from './repositories/contracts';

export interface LocationFilter {
  division?: string;
  district?: string;
}

export interface HospitalFilter extends LocationFilter {
  text?: string;
  kind?: HospitalKind;
  ownership?: Ownership;
  specialtyId?: ID;
  emergencyOnly?: boolean;
  verifiedOnly?: boolean;
}

export interface DoctorFilter extends LocationFilter {
  text?: string;
  specialtyId?: ID;
  hospitalId?: ID;
  maxFee?: number;
  verifiedOnly?: boolean;
}

export interface DiagnosticFilter extends LocationFilter {
  text?: string;
  testId?: ID;
  verifiedOnly?: boolean;
}

const inLocation = (a: { division: string; district: string }, f: LocationFilter) =>
  (!f.division || a.division === f.division) && (!f.district || a.district === f.district);

export function createDirectoryService(repo: DirectoryRepository) {
  return {
    listSpecialties: () => repo.listSpecialties(),
    listDiagnosticTests: () => repo.listDiagnosticTests(),
    getHospital: (id: ID) => repo.getHospital(id),
    getDoctor: (id: ID) => repo.getDoctor(id),
    getDiagnosticCenter: (id: ID) => repo.getDiagnosticCenter(id),
    listHospitals: () => repo.listHospitals(),
    listDoctors: () => repo.listDoctors(),
    listDiagnosticCenters: () => repo.listDiagnosticCenters(),

    /** Divisions and districts that actually have providers listed. */
    async listLocations() {
      const [hospitals, centers] = await Promise.all([repo.listHospitals(), repo.listDiagnosticCenters()]);
      const addresses = [...hospitals, ...centers].map((p) => p.address);
      return {
        divisions: uniqueSorted(addresses.map((a) => a.division)),
        districts: uniqueSorted(addresses.map((a) => a.district)),
      };
    },

    async searchHospitals(f: HospitalFilter = {}): Promise<Hospital[]> {
      const all = await repo.listHospitals();
      return all.filter(
        (h) =>
          matchesText(f.text ?? '', h.name, h.address.area, h.address.district) &&
          inLocation(h.address, f) &&
          (!f.kind || h.kind === f.kind) &&
          (!f.ownership || h.ownership === f.ownership) &&
          (!f.specialtyId || h.departments.some((d) => d.specialtyId === f.specialtyId)) &&
          (!f.emergencyOnly || h.hasEmergency) &&
          (!f.verifiedOnly || h.verified),
      );
    },

    async searchDoctors(f: DoctorFilter = {}): Promise<Doctor[]> {
      const [all, hospitals] = await Promise.all([repo.listDoctors(), repo.listHospitals()]);
      const hospitalById = new Map(hospitals.map((h) => [h.id, h]));

      return all.filter((d) => {
        // A doctor matches location/hospital/fee filters if ANY chamber does.
        const chambers = d.chambers.filter((c) => {
          const h = hospitalById.get(c.hospitalId);
          return (
            h !== undefined &&
            inLocation(h.address, f) &&
            (!f.hospitalId || c.hospitalId === f.hospitalId) &&
            (f.maxFee === undefined || c.fee <= f.maxFee)
          );
        });
        return (
          chambers.length > 0 &&
          matchesText(f.text ?? '', d.name, d.degrees.join(' '), d.bmdcRegNo) &&
          (!f.specialtyId || d.specialtyId === f.specialtyId) &&
          (!f.verifiedOnly || d.verified)
        );
      });
    },

    async searchDiagnosticCenters(f: DiagnosticFilter = {}): Promise<DiagnosticCenter[]> {
      const all = await repo.listDiagnosticCenters();
      return all.filter(
        (c) =>
          matchesText(f.text ?? '', c.name, c.address.area) &&
          inLocation(c.address, f) &&
          (!f.testId || c.tests.some((t) => t.testId === f.testId)) &&
          (!f.verifiedOnly || c.verified),
      );
    },
  };
}

export type DirectoryService = ReturnType<typeof createDirectoryService>;
