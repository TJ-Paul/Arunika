import type { HospitalKind, Ownership } from '@/domain/types';

export const KIND_LABEL: Record<HospitalKind, string> = {
  'medical-college': 'Medical College Hospital',
  specialised: 'Specialised Institute',
  'district-hospital': 'District Hospital',
  hospital: 'Hospital',
  clinic: 'Clinic',
  'medical-center': 'Medical Centre',
};

export const OWNERSHIP_LABEL: Record<Ownership, string> = {
  government: 'Government',
  private: 'Private',
  ngo: 'NGO',
};
