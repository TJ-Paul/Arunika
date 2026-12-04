/**
 * Family connections: send a request by mobile number, accept or decline,
 * remove, and read a connected person's records (only with an accepted link).
 * Rules live in domain/family; this service validates, loads and saves.
 */
import { canView, entriesFor, type FamilyEntry, type FamilyLink, type Relation } from '@/domain/family/family';
import { missedDoses } from '@/domain/health/meds';
import type { HealthRecord } from '@/domain/health/types';
import type { MaternalRecord } from '@/domain/maternal/types';
import type { ID, PatientProfile } from '@/domain/types';
import { newId } from '@/lib/id';
import type { FamilyRepository, HealthRepository, MaternalRepository } from './repositories/contracts';

export class FamilyError extends Error {}

export interface FamilyMember extends FamilyEntry {
  profile: PatientProfile;
}

export function createFamilyService(deps: {
  repo: FamilyRepository;
  health: HealthRepository;
  maternal: MaternalRepository;
  /** Patient accounts known on this device. */
  findByPhone: (phone: string) => PatientProfile | undefined;
  findById: (id: ID) => PatientProfile | undefined;
}) {
  return {
    async list(me: ID): Promise<FamilyMember[]> {
      const links = await deps.repo.list();
      return entriesFor(links, me).flatMap((e) => {
        const profile = deps.findById(e.otherId);
        return profile ? [{ ...e, profile }] : [];
      });
    },

    /** Sends a request: `relation` is what that person is to me. */
    async request(me: ID, phone: string, relation: Relation) {
      const other = deps.findByPhone(phone);
      if (!other) throw new FamilyError('No account uses this mobile number on Arunika yet.');
      if (other.id === me) throw new FamilyError('That is your own number.');
      const links = await deps.repo.list();
      if (entriesFor(links, me).some((e) => e.otherId === other.id))
        throw new FamilyError('You are already connected to this person (or a request is waiting).');
      const link: FamilyLink = {
        id: newId('fam'),
        fromId: me,
        toId: other.id,
        relation,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      await deps.repo.saveAll([...links, link]);
      return other;
    },

    async accept(me: ID, linkId: ID) {
      const links = await deps.repo.list();
      await deps.repo.saveAll(links.map((l) => (l.id === linkId && l.toId === me ? { ...l, status: 'accepted' } : l)));
    },

    /** Declines a request, cancels one I sent, or removes a connection. */
    async remove(me: ID, linkId: ID) {
      const links = await deps.repo.list();
      await deps.repo.saveAll(links.filter((l) => !(l.id === linkId && (l.fromId === me || l.toId === me))));
    },

    /**
     * Ticks or unticks a connected person's dose, e.g. a son marking that his
     * father took his medicine after a phone call.
     */
    async toggleDose(me: ID, otherId: ID, medicationId: ID, date: string, time: string): Promise<HealthRecord> {
      if (!canView(await deps.repo.list(), me, otherId)) throw new FamilyError('You are not connected to this person.');
      const r = await deps.health.load(otherId);
      const match = (d: { medicationId: ID; date: string; time: string }) =>
        d.medicationId === medicationId && d.date === date && d.time === time;
      const next = {
        ...r,
        dosesTaken: r.dosesTaken.some(match)
          ? r.dosesTaken.filter((d) => !match(d))
          : [...r.dosesTaken, { medicationId, date, time }],
      };
      await deps.health.save(otherId, next);
      return next;
    },

    /** Connected people with doses due earlier today and not ticked. */
    async missed(me: ID, day: string, now: string) {
      const members = (await this.list(me)).filter((m) => m.link.status === 'accepted');
      const out = [];
      for (const m of members) {
        const h = await deps.health.load(m.otherId);
        const doses = missedDoses(day, now, h.medications, h.dosesTaken);
        if (doses.length) out.push({ member: m, doses });
      }
      return out;
    },

    /** A connected person's records; refuses without an accepted link. */
    async records(me: ID, otherId: ID): Promise<{ health: HealthRecord; maternal: MaternalRecord }> {
      if (!canView(await deps.repo.list(), me, otherId)) throw new FamilyError('You are not connected to this person.');
      return { health: await deps.health.load(otherId), maternal: await deps.maternal.load(otherId) };
    },
  };
}

export type FamilyService = ReturnType<typeof createFamilyService>;
