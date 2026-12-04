/**
 * Family connections: people link their accounts (spouse, parent, child,
 * sibling) so each can see the other's health at a glance — e.g. a husband
 * following his wife's pregnancy, or a daughter checking her father's
 * medicines. A link starts as a request and only counts once the other
 * person accepts it.
 */
import type { Gender, ID } from '../types';

export type Relation = 'spouse' | 'parent' | 'child' | 'sibling' | 'other';

export const RELATIONS: Relation[] = ['spouse', 'parent', 'child', 'sibling', 'other'];

export interface FamilyLink {
  id: ID;
  /** Who sent the request. */
  fromId: ID;
  toId: ID;
  /** What `to` is to `from`: "my wife" = spouse, "my father" = parent. */
  relation: Relation;
  status: 'pending' | 'accepted';
  createdAt: string;
}

/** The same relation seen from the other side. */
export function inverseRelation(r: Relation): Relation {
  if (r === 'parent') return 'child';
  if (r === 'child') return 'parent';
  return r;
}

/** One connection as seen by `me`. */
export interface FamilyEntry {
  link: FamilyLink;
  otherId: ID;
  /** What the other person is to me. */
  relation: Relation;
  /** A request someone sent me that I haven't answered. */
  incoming: boolean;
}

export function entriesFor(links: FamilyLink[], me: ID): FamilyEntry[] {
  return links
    .filter((l) => l.fromId === me || l.toId === me)
    .map((link) =>
      link.fromId === me
        ? { link, otherId: link.toId, relation: link.relation, incoming: false }
        : { link, otherId: link.fromId, relation: inverseRelation(link.relation), incoming: link.status === 'pending' },
    );
}

/** Whether `viewer` may see `patient`'s health (an accepted link either way). */
export const canView = (links: FamilyLink[], viewer: ID, patient: ID) =>
  links.some(
    (l) =>
      l.status === 'accepted' &&
      ((l.fromId === viewer && l.toId === patient) || (l.fromId === patient && l.toId === viewer)),
  );

/** i18n key suffix for the relation, worded by the other person's gender ("wife", "father"…). */
export function relationWord(r: Relation, gender?: Gender): string {
  const g = gender === 'male' ? 'm' : gender === 'female' ? 'f' : 'n';
  return r === 'other' ? 'other' : `${r}.${g}`;
}
