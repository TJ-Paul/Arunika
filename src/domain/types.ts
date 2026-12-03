/**
 * Core domain model for the National Healthcare Network (Phase A).
 *
 * These types are storage-agnostic: the same shapes will be returned by the
 * local repositories today and by the HTTP API later.
 */

export type ID = string;

/** ISO-8601 date-time string, e.g. "2026-12-04T10:30:00.000Z". */
export type ISODateTime = string;

/** 24h clock time "HH:mm", e.g. "09:30". */
export type ClockTime = string;

/** 0 = Sunday … 6 = Saturday (matches Date#getDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Ownership = 'government' | 'private' | 'ngo';

export interface Address {
  division: string;
  district: string;
  area: string;
  street: string;
}

export interface Contact {
  phone: string;
  email?: string;
}

/** Shared fields for every listed provider (hospital, diagnostic centre, …). */
export interface ProviderBase {
  id: ID;
  name: string;
  ownership: Ownership;
  address: Address;
  contact: Contact;
  /** True once the provider has been verified by the platform. */
  verified: boolean;
}

// ---------- Specialties ----------

export interface Specialty {
  id: ID;
  name: string;
  nameBn: string;
}

// ---------- Hospitals ----------

export type HospitalKind = 'hospital' | 'clinic' | 'medical-center';

/** Current availability of a service/department. */
export type ServiceStatus = 'available' | 'limited' | 'unavailable';

export interface Department {
  specialtyId: ID;
  status: ServiceStatus;
}

export interface Hospital extends ProviderBase {
  kind: HospitalKind;
  departments: Department[];
  facilities: string[];
  hasEmergency: boolean;
  /** Published general-ward bed charge per day (BDT), if disclosed. */
  bedChargePerDay?: number;
}

// ---------- Doctors ----------

export interface WeeklySlot {
  day: Weekday;
  start: ClockTime;
  end: ClockTime;
  slotMinutes: number;
}

/** A place where a doctor sees patients, with its own fee and timetable. */
export interface Chamber {
  hospitalId: ID;
  fee: number;
  schedule: WeeklySlot[];
}

export interface Doctor {
  id: ID;
  name: string;
  bmdcRegNo: string;
  degrees: string[];
  specialtyId: ID;
  experienceYears: number;
  verified: boolean;
  chambers: Chamber[];
}

// ---------- Diagnostics ----------

export interface DiagnosticTest {
  id: ID;
  name: string;
  category: string;
}

export interface TestOffering {
  testId: ID;
  price: number;
  /** Estimated hours until the report is ready. */
  reportHours: number;
  available: boolean;
}

export interface DiagnosticCenter extends ProviderBase {
  tests: TestOffering[];
}

// ---------- Patients & appointments ----------

export interface PatientProfile {
  id: ID;
  name: string;
  phone: string;
}

export type AppointmentStatus = 'booked' | 'cancelled';

export interface Appointment {
  id: ID;
  patientId: ID;
  doctorId: ID;
  hospitalId: ID;
  start: ISODateTime;
  durationMinutes: number;
  status: AppointmentStatus;
  reason?: string;
  createdAt: ISODateTime;
}

/** A bookable time window computed from a chamber schedule. */
export interface TimeSlot {
  doctorId: ID;
  hospitalId: ID;
  start: ISODateTime;
  durationMinutes: number;
}
