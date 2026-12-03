/**
 * Healthcare Service Availability: answers "where can I get X right now?"
 *  - which hospitals run a department (and its current status)
 *  - which doctors of a specialty have open slots, and when
 *  - which diagnostic centres can do a given test
 */
import type { DiagnosticCenter, Doctor, Hospital, ID, ServiceStatus, TestOffering, TimeSlot } from '@/domain/types';
import type { AppointmentService } from './appointmentService';
import type { DirectoryService, LocationFilter } from './directoryService';

export interface DepartmentAvailability {
  hospital: Hospital;
  status: ServiceStatus;
}

export interface DoctorAvailability {
  doctor: Doctor;
  nextSlot?: TimeSlot;
}

export interface TestAvailability {
  center: DiagnosticCenter;
  offering: TestOffering;
}

const STATUS_ORDER: Record<ServiceStatus, number> = { available: 0, limited: 1, unknown: 2, unavailable: 3 };

export function createAvailabilityService(directory: DirectoryService, appointments: AppointmentService) {
  return {
    async bySpecialty(specialtyId: ID, location: LocationFilter = {}) {
      const [hospitals, doctors] = await Promise.all([
        directory.searchHospitals({ ...location, specialtyId }),
        directory.searchDoctors({ ...location, specialtyId }),
      ]);

      const departments: DepartmentAvailability[] = hospitals
        .map((hospital) => ({
          hospital,
          status: hospital.departments.find((d) => d.specialtyId === specialtyId)!.status,
        }))
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);

      const doctorAvailability: DoctorAvailability[] = await Promise.all(
        doctors.map(async (doctor) => ({ doctor, nextSlot: await appointments.getNextAvailable(doctor.id) })),
      );
      // Soonest first; fully booked doctors last.
      doctorAvailability.sort((a, b) => (a.nextSlot?.start ?? '￿').localeCompare(b.nextSlot?.start ?? '￿'));

      return { departments, doctors: doctorAvailability };
    },

    async byTest(testId: ID, location: LocationFilter = {}): Promise<TestAvailability[]> {
      const centers = await directory.searchDiagnosticCenters({ ...location, testId });
      return centers
        .map((center) => ({ center, offering: center.tests.find((t) => t.testId === testId)! }))
        .sort(
          (a, b) => Number(b.offering.available) - Number(a.offering.available) || a.offering.price - b.offering.price,
        );
    },
  };
}

export type AvailabilityService = ReturnType<typeof createAvailabilityService>;
