/**
 * Repository contracts — the ONLY boundary between the app and its data source.
 *
 * Today they are implemented with seed data + localStorage. When the backend
 * arrives, add HTTP implementations of these same interfaces and switch them
 * in `services/container.ts`. Nothing else in the app needs to change.
 *
 * All methods are async so callers are already written for network latency.
 */
import type {
  Appointment,
  AppointmentStatus,
  DiagnosticCenter,
  DiagnosticTest,
  Doctor,
  GeoPoint,
  Hospital,
  ID,
  PatientProfile,
  Specialty,
} from '@/domain/types';
import type { MaternalRecord } from '@/domain/maternal/types';
import type { HealthRecord } from '@/domain/health/types';
import type { FamilyLink } from '@/domain/family/family';

export interface DirectoryRepository {
  listSpecialties(): Promise<Specialty[]>;
  listHospitals(): Promise<Hospital[]>;
  getHospital(id: ID): Promise<Hospital | undefined>;
  listDoctors(): Promise<Doctor[]>;
  getDoctor(id: ID): Promise<Doctor | undefined>;
  listDiagnosticTests(): Promise<DiagnosticTest[]>;
  listDiagnosticCenters(): Promise<DiagnosticCenter[]>;
  getDiagnosticCenter(id: ID): Promise<DiagnosticCenter | undefined>;
  /** Approximate centre point of each district, keyed by district name. */
  listDistrictCentres(): Promise<Record<string, GeoPoint>>;
}

export interface AppointmentQuery {
  patientId?: ID;
  doctorId?: ID;
  status?: AppointmentStatus;
}

export interface AppointmentRepository {
  list(query?: AppointmentQuery): Promise<Appointment[]>;
  create(appointment: Appointment): Promise<Appointment>;
  updateStatus(id: ID, status: AppointmentStatus): Promise<Appointment>;
}

export interface ProfileRepository {
  getCurrent(): Promise<PatientProfile | undefined>;
  save(profile: PatientProfile): Promise<PatientProfile>;
  /** Signs the current profile out (the patient's records are kept). */
  clear(): Promise<void>;
}

/** Mother & newborn records, one document per patient. */
export interface MaternalRepository {
  load(patientId: ID): Promise<MaternalRecord>;
  save(patientId: ID, record: MaternalRecord): Promise<void>;
}

/** Personal health record, one document per patient. */
export interface HealthRepository {
  load(patientId: ID): Promise<HealthRecord>;
  save(patientId: ID, record: HealthRecord): Promise<void>;
}

/** Family connections between patient accounts (all links, both directions). */
export interface FamilyRepository {
  list(): Promise<FamilyLink[]>;
  saveAll(links: FamilyLink[]): Promise<void>;
}
