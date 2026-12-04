/**
 * DEMO accounts for showcasing the prototype — hard-coded, no real
 * authentication. Patients map to the five sample patients
 * (data/seed/samplePatients.ts). Replaced by NID / BMDC-verified sign-in
 * when the backend arrives; never use real passwords here.
 */
import type { ID } from '@/domain/types';

export interface DemoPatientAccount {
  phone: string;
  password: string;
  patientId: ID;
  /** Doctor-access code seeded on this patient's record (valid 30 days). */
  accessCode: string;
}

export interface DemoDoctor {
  id: ID;
  phone: string;
  password: string;
  name: string;
  specialty: { en: string; bn: string };
  bmdc: string;
  /** Which sample patients see this doctor, for the demo. */
  patients: { en: string; bn: string };
}

export const DEMO_PATIENT_ACCOUNTS: DemoPatientAccount[] = [
  { phone: '01700000001', accessCode: '111111', password: 'karim123', patientId: 'pt_sample_karim' },
  { phone: '01700000002', accessCode: '222222', password: 'rahima123', patientId: 'pt_sample_rahima' },
  { phone: '01700000003', accessCode: '333333', password: 'nusrat123', patientId: 'pt_sample_nusrat' },
  { phone: '01700000004', accessCode: '444444', password: 'hamid123', patientId: 'pt_sample_hamid' },
  { phone: '01700000005', accessCode: '555555', password: 'tanvir123', patientId: 'pt_sample_tanvir' },
];

export const DEMO_DOCTORS: DemoDoctor[] = [
  {
    id: 'dr_demo_farhana',
    phone: '01800000001',
    password: 'farhana123',
    name: 'Dr. Farhana Rahman',
    specialty: { en: 'Gynaecology & Obstetrics', bn: 'স্ত্রীরোগ ও প্রসূতি' },
    bmdc: 'A-00001 (demo)',
    patients: { en: 'Rahima’s pregnancy', bn: 'রহিমার গর্ভকালীন চিকিৎসা' },
  },
  {
    id: 'dr_demo_mahmud',
    phone: '01800000002',
    password: 'mahmud123',
    name: 'Dr. Mahmud Hasan',
    specialty: { en: 'Medicine', bn: 'মেডিসিন' },
    bmdc: 'A-00002 (demo)',
    patients: { en: 'Karim, Nusrat, Hamid, Tanvir', bn: 'করিম, নুসরাত, হামিদ, তানভীর' },
  },
];
