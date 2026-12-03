/**
 * Composition root. Wires repositories into services.
 *
 * To move to a real backend: replace the `create*Repository` calls
 * below with HTTP-backed implementations of the same contracts.
 */
import { createAppointmentService } from './appointmentService';
import { createAvailabilityService } from './availabilityService';
import { createDirectoryService } from './directoryService';
import { createMaternalService } from './maternalService';
import { createNearbyService } from './nearbyService';
import { createNominatimPlaceSearch } from './placeSearchService';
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
const maternal = createMaternalService(createLocalMaternalRepository(store));

export const services = {
  directory,
  appointments,
  availability,
  nearby,
  places,
  maternal,
  profile: profileRepo,
} as const;

export type Services = typeof services;
