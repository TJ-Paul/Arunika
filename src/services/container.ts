/**
 * Composition root. Wires repositories into services.
 *
 * To move to a real backend: replace the three `create*Repository` calls
 * below with HTTP-backed implementations of the same contracts.
 */
import { createAppointmentService } from './appointmentService';
import { createAvailabilityService } from './availabilityService';
import { createDirectoryService } from './directoryService';
import { createLocalAppointmentRepository } from './repositories/local/localAppointmentRepository';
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

export const services = {
  directory,
  appointments,
  availability,
  profile: profileRepo,
} as const;

export type Services = typeof services;
