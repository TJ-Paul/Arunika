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

export interface GeoPoint {
  lat: number;
  lng: number;
}

/**
 * How precise a provider's map position is:
 *  - 'exact': geocoded from the facility's own name
 *  - 'district': placed at the district centre (approximate)
 */
export type LocationPrecision = 'exact' | 'district';

export interface GeoLocation extends GeoPoint {
  precision: LocationPrecision;
}

/** Shape of src/data/seed/coordinates.json (written by scripts/geocode.ts). */
export interface CoordinatesFile {
  districts: Record<string, GeoPoint>;
  providers: Record<string, GeoLocation>;
}

export interface Address {
  division: string;
  district: string;
  area: string;
  street?: string;
  /** Map position, if known. */
  location?: GeoLocation;
}

export interface Contact {
  phone?: string;
  email?: string;
  website?: string;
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
  /**
   * Where the listing came from:
   *  - 'sample': fictional demo record
   *  - 'public': real record compiled from public sources, not yet confirmed
   */
  source: DataSource;
  /** Links to where the public information was found. */
  sourceUrls?: string[];
}

export type DataSource = 'sample' | 'public';

/**
 * Where a price came from:
 *  - 'published': taken from a real published price list
 *  - 'estimated': filler based on real published prices for similar providers
 *  - 'sample': part of a fictional demo record
 */
export type PriceBasis = 'published' | 'estimated' | 'sample';

// ---------- Specialties ----------

export interface Specialty {
  id: ID;
  name: string;
  nameBn: string;
}

// ---------- Hospitals ----------

export type HospitalKind =
  | 'medical-college'
  | 'specialised'
  | 'district-hospital'
  | 'hospital'
  | 'clinic'
  | 'medical-center';

/** Current availability of a service/department. */
/** 'unknown' = the provider has not reported a live status yet. */
export type ServiceStatus = 'available' | 'limited' | 'unavailable' | 'unknown';

export interface Department {
  specialtyId: ID;
  status: ServiceStatus;
}

export interface Hospital extends ProviderBase {
  kind: HospitalKind;
  departments: Department[];
  facilities: string[];
  hasEmergency: boolean;
  /** General-ward bed charge per day (BDT), if known. */
  bedChargePerDay?: number;
  bedChargeBasis?: PriceBasis;
  beds?: number;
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
  /** Sample doctors use an "S-" prefix so they can never match a real BMDC number. */
  bmdcRegNo: string;
  /** All doctors are 'sample' until real doctors register on the platform. */
  source: DataSource;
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
  priceBasis: PriceBasis;
}

export interface DiagnosticCenter extends ProviderBase {
  tests: TestOffering[];
}

// ---------- Patients & appointments ----------

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

/** Used to show only what applies (e.g. pregnancy tracking is for women). */
export type Gender = 'female' | 'male' | 'other';

export interface PatientProfile {
  id: ID;
  name: string;
  phone: string;
  gender?: Gender;
  // Optional health details, shown on the printable health card.
  dob?: string;
  bloodGroup?: BloodGroup;
  allergies?: string;
  conditions?: string;
  medications?: string;
  emergencyContact?: { name: string; phone: string };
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
