/**
 * Composition root. Wires repositories into services.
 *
 * To move to a real backend: replace the `create*Repository` calls
 * below with HTTP-backed implementations of the same contracts.
 */
import { createAppointmentService } from './appointmentService';
import { createAuthService } from './authService';
import { createAvailabilityService } from './availabilityService';
import { createDirectoryService } from './directoryService';
import { createFamilyService } from './familyService';
import { createHomeLayoutService } from './homeLayoutService';
import { createHealthService } from './healthService';
import { createMaternalService } from './maternalService';
import { createSampleDataService } from './sampleDataService';
import { createNearbyService } from './nearbyService';
import { createNominatimPlaceSearch } from './placeSearchService';
import { createLocalHealthRepository } from './repositories/local/localHealthRepository';
import { createLocalFamilyRepository } from './repositories/local/localFamilyRepository';
import { createLocalAppointmentRepository } from './repositories/local/localAppointmentRepository';
import { createLocalMaternalRepository } from './repositories/local/localMaternalRepository';
import { createLocalProfileRepository } from './repositories/local/localProfileRepository';
import { createSeedDirectoryRepository } from './repositories/local/seedDirectoryRepository';
import { createBrowserStore } from './repositories/local/storage';

const store = createBrowserStore();
const directoryRepo = createSeedDirectoryRepository();
const appointmentRepo = createLocalAppointmentRepository(store);
const profileRepo = createLocalProfileRepository(store);

const directory = createDirectoryService(directoryRepo);
const appointments = createAppointmentService(directoryRepo, appointmentRepo);
const availability = createAvailabilityService(directory, appointments);
const nearby = createNearbyService(directory);
const places = createNominatimPlaceSearch();
const maternalRepo = createLocalMaternalRepository(store);
const healthRepo = createLocalHealthRepository(store);
const maternal = createMaternalService(maternalRepo);
const health = createHealthService(healthRepo);
/** Prototype only: pre-loaded sample patients. */
const familyRepo = createLocalFamilyRepository(store);
const samples = createSampleDataService({
  store,
  profiles: profileRepo,
  health: healthRepo,
  maternal: maternalRepo,
  family: familyRepo,
});

/** Prototype only: hard-coded demo sign-in (5 patients, 2 doctors). */
const auth = createAuthService({
  store,
  profiles: profileRepo,
  samplePatients: () => samples.list().map((s) => s.profile),
});

/** Family connections between patient accounts on this device. */
const family = createFamilyService({
  repo: familyRepo,
  health: healthRepo,
  maternal: maternalRepo,
  findByPhone: (phone) => auth.patientByPhone(phone),
  // Device-created accounts first: their saved profile has the latest edits.
  findById: (id) => [...auth.patients()].reverse().find((p) => p.id === id),
});

export const services = {
  directory,
  appointments,
  availability,
  nearby,
  places,
  maternal,
  health,
  samples,
  auth,
  family,
  homeLayout: createHomeLayoutService(store),
  profile: profileRepo,
} as const;

export type Services = typeof services;
