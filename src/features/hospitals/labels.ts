import type { HospitalKind, Ownership, Specialty } from '@/domain/types';
import { getLanguage } from '@/i18n/runtime';

const KIND: Record<HospitalKind, { en: string; bn: string }> = {
  'medical-college': { en: 'Medical College Hospital', bn: 'মেডিকেল কলেজ হাসপাতাল' },
  specialised: { en: 'Specialised Institute', bn: 'বিশেষায়িত ইনস্টিটিউট' },
  'district-hospital': { en: 'District Hospital', bn: 'জেলা হাসপাতাল' },
  hospital: { en: 'Hospital', bn: 'হাসপাতাল' },
  clinic: { en: 'Clinic', bn: 'ক্লিনিক' },
  'medical-center': { en: 'Medical Centre', bn: 'মেডিকেল সেন্টার' },
};

const OWNERSHIP: Record<Ownership, { en: string; bn: string }> = {
  government: { en: 'Government', bn: 'সরকারি' },
  private: { en: 'Private', bn: 'বেসরকারি' },
  ngo: { en: 'NGO', bn: 'এনজিও' },
};

/** Hospital type label in the current language. */
export const kindLabel = (k: HospitalKind) => KIND[k][getLanguage()];
/** Ownership label in the current language. */
export const ownershipLabel = (o: Ownership) => OWNERSHIP[o][getLanguage()];

/** All hospital types / ownerships, e.g. for filter dropdowns. */
export const HOSPITAL_KINDS = Object.keys(KIND) as HospitalKind[];
export const OWNERSHIPS = Object.keys(OWNERSHIP) as Ownership[];

/**
 * Bangla names for the facility tags used in the seed data. Facilities are
 * stored as English text; unknown ones (and English mode) show as listed.
 */
const FACILITY_BN: Record<string, string> = {
  'Accident & Emergency': 'দুর্ঘটনা ও জরুরি বিভাগ',
  Ambulance: 'অ্যাম্বুলেন্স',
  'Blood Bank': 'ব্লাড ব্যাংক',
  'Bone marrow transplant': 'বোন ম্যারো প্রতিস্থাপন',
  CCU: 'সিসিইউ',
  'CT Scan': 'সিটি স্ক্যান',
  'Cancer Care Centre': 'ক্যান্সার চিকিৎসা কেন্দ্র',
  'Cardiac care': 'হৃদরোগ চিকিৎসা',
  'Cath Lab': 'ক্যাথ ল্যাব',
  Dialysis: 'ডায়ালাইসিস',
  Endoscopy: 'এন্ডোস্কোপি',
  ICU: 'আইসিইউ',
  'Labour Room': 'প্রসব কক্ষ',
  MRI: 'এমআরআই',
  NICU: 'এনআইসিইউ (নবজাতক)',
  'Palliative care': 'প্যালিয়েটিভ কেয়ার',
  Pharmacy: 'ফার্মেসি',
  Rehabilitation: 'পুনর্বাসন',
  'Travellers’ clinic': 'ভ্রমণকারীদের ক্লিনিক',
  Ultrasound: 'আল্ট্রাসাউন্ড',
  'Vaccination Centre': 'টিকাদান কেন্দ্র',
};

/** Facility tag in the current language. */
export const facilityLabel = (f: string) => (getLanguage() === 'bn' ? (FACILITY_BN[f] ?? f) : f);

/**
 * Specialty name in the current language. The shared lookup only returns the
 * English name, so this uses the specialty list (which carries `nameBn`).
 */
export function specialtyLabel(specialties: Specialty[], id: string): string {
  const s = specialties.find((x) => x.id === id);
  if (!s) return id;
  return getLanguage() === 'bn' ? s.nameBn : s.name;
}
