/**
 * Checks medicines against a patient's allergies, so a doctor (or the patient)
 * is warned before a prescription that may cause a reaction.
 *
 * A small, explainable rule table, not a full drug database: an allergy to a
 * drug, or to a drug group, flags every medicine in that group. Some groups
 * also give a softer "caution" for a related group (penicillin ↔
 * cephalosporins). It matches generic names only; brand names need the real
 * drug database that comes with the backend.
 */
import type { Allergy } from './types';

interface DrugGroup {
  id: string;
  /** Words a patient might write for the whole group. */
  aliases: string[];
  /** Generic medicine names in the group. */
  members: string[];
  /** Related groups that deserve a caution (cross-reactivity). */
  caution?: string[];
}

export const DRUG_GROUPS: DrugGroup[] = [
  {
    id: 'penicillin',
    aliases: ['penicillin', 'penicillins'],
    members: [
      'penicillin',
      'amoxicillin',
      'ampicillin',
      'cloxacillin',
      'flucloxacillin',
      'phenoxymethylpenicillin',
      'benzylpenicillin',
      'piperacillin',
      'co-amoxiclav',
      'amoxiclav',
    ],
    caution: ['cephalosporin'],
  },
  {
    id: 'cephalosporin',
    aliases: ['cephalosporin', 'cephalosporins'],
    members: [
      'cefalexin',
      'cephalexin',
      'cefradine',
      'cephradine',
      'cefuroxime',
      'cefixime',
      'cefpodoxime',
      'ceftriaxone',
      'cefotaxime',
      'ceftazidime',
      'cefepime',
    ],
    caution: ['penicillin'],
  },
  {
    id: 'sulfa',
    aliases: ['sulfa', 'sulpha', 'sulfonamide', 'sulphonamide', 'sulfonamides', 'sulphonamides'],
    members: ['sulfamethoxazole', 'co-trimoxazole', 'cotrimoxazole', 'sulfadiazine', 'sulfasalazine'],
  },
  {
    id: 'nsaid',
    aliases: ['nsaid', 'nsaids'],
    members: [
      'aspirin',
      'ibuprofen',
      'diclofenac',
      'naproxen',
      'ketorolac',
      'mefenamic acid',
      'indomethacin',
      'aceclofenac',
      'piroxicam',
      'etoricoxib',
      'celecoxib',
    ],
  },
  { id: 'macrolide', aliases: ['macrolide', 'macrolides'], members: ['azithromycin', 'clarithromycin', 'erythromycin'] },
  {
    id: 'quinolone',
    aliases: ['quinolone', 'quinolones', 'fluoroquinolone', 'fluoroquinolones'],
    members: ['ciprofloxacin', 'levofloxacin', 'moxifloxacin', 'ofloxacin', 'norfloxacin'],
  },
  { id: 'tetracycline', aliases: ['tetracyclines'], members: ['tetracycline', 'doxycycline', 'minocycline'] },
  {
    id: 'opioid',
    aliases: ['opioid', 'opioids', 'opiate', 'opiates'],
    members: ['codeine', 'tramadol', 'morphine', 'pethidine', 'tapentadol'],
  },
  { id: 'nitroimidazole', aliases: ['nitroimidazole'], members: ['metronidazole', 'tinidazole', 'ornidazole'] },
];

export type ConflictLevel = 'avoid' | 'caution';

export interface AllergyConflict {
  medicine: string;
  allergy: Allergy;
  level: ConflictLevel;
  /** The drug group behind the match, if any (used in the explanation). */
  groupId?: string;
}

const normalise = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ');

/** Groups an allergy refers to: by group name, or by naming one of its drugs. */
const groupsForAllergy = (s: string) => DRUG_GROUPS.filter((g) => g.aliases.includes(s) || g.members.includes(s));

/** Groups a medicine belongs to. Matches "Amoxicillin 500 mg" too. */
const groupsForMedicine = (m: string) => DRUG_GROUPS.filter((g) => g.members.some((name) => m.includes(name)));

/** Every allergy one medicine runs into, "avoid" before "caution". */
export function checkMedicine(medicine: string, allergies: Allergy[]): AllergyConflict[] {
  const m = normalise(medicine);
  if (!m) return [];
  const medGroups = groupsForMedicine(m);
  const conflicts: AllergyConflict[] = [];

  for (const allergy of allergies) {
    const s = normalise(allergy.substance);
    if (!s) continue;

    // The allergy names this medicine directly.
    if (m.includes(s)) {
      conflicts.push({ medicine, allergy, level: 'avoid' });
      continue;
    }
    const allergyGroups = groupsForAllergy(s);
    const same = medGroups.find((g) => allergyGroups.includes(g));
    if (same) {
      conflicts.push({ medicine, allergy, level: 'avoid', groupId: same.id });
      continue;
    }
    const related = medGroups.find((g) => allergyGroups.some((a) => a.caution?.includes(g.id)));
    if (related) conflicts.push({ medicine, allergy, level: 'caution', groupId: related.id });
  }
  return conflicts.sort((a, b) => (a.level === b.level ? 0 : a.level === 'avoid' ? -1 : 1));
}

/** Checks every medicine on a prescription. */
export const checkPrescription = (medicines: string[], allergies: Allergy[]) =>
  medicines.flatMap((m) => checkMedicine(m, allergies));
