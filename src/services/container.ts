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
import { createHealthService } from './healthService';
import { createMaternalService } from './maternalService';
import { createSampleDataService } from './sampleDataService';
import { createNearbyService } from './nearbyService';
import { createNominatimPlaceSearch } from './placeSearchService';
import { createLocalHealthRepository } from './repositories/local/localHealthRepository';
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
const samples = createSampleDataService({ store, profiles: profileRepo, health: healthRepo, maternal: maternalRepo });

/** Prototype only: hard-coded demo sign-in (5 patients, 2 doctors). */
const auth = createAuthService({
  store,
  profiles: profileRepo,
  samplePatients: () => samples.list().map((s) => s.profile),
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
  profile: profileRepo,
} as const;

export type Services = typeof services;
