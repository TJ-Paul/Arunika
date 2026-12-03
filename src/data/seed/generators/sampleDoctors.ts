/**
 * Generates SAMPLE doctors for real (public-listing) hospitals so every
 * hospital can be searched and booked in the demo.
 *
 * Every generated doctor:
 *  - has `source: 'sample'` and `verified: false` (shown as "Sample data")
 *  - has a BMDC number starting with "S-", which can never match a real one
 *  - has a fictional name built from common Bangladeshi first/last names
 *
 * Fees follow typical public patterns: government outpatient ticket (BDT 10),
 * NGO hospitals mid-range, private hospitals higher, premium hospitals highest.
 */
import type { Doctor, Hospital, ID, Weekday, WeeklySlot } from '@/domain/types';
import { seededRandom, type Random } from './random';

const FIRST_NAMES = [
  'Abdullah',
  'Afsana',
  'Ahsan',
  'Anika',
  'Arif',
  'Ayesha',
  'Fahim',
  'Farzana',
  'Habib',
  'Hasina',
  'Imtiaz',
  'Jannatul',
  'Kamrul',
  'Laila',
  'Mahbub',
  'Marium',
  'Mehedi',
  'Mithila',
  'Nafis',
  'Nasrin',
  'Nazmul',
  'Nusrat',
  'Rafiq',
  'Rehana',
  'Rezaul',
  'Sabina',
  'Saiful',
  'Salma',
  'Shahidul',
  'Sharmin',
  'Shirin',
  'Sohel',
  'Sumaiya',
  'Tahmina',
  'Tanvir',
  'Tasnim',
  'Towhid',
  'Zakir',
  'Ziaul',
  'Mousumi',
  'Partha',
  'Sujit',
  'Ananya',
  'Debashish',
  'Rupa',
  'Subrata',
  'Moumita',
  'Pranab',
] as const;

const LAST_NAMES = [
  'Ahmed',
  'Akter',
  'Alam',
  'Begum',
  'Biswas',
  'Chowdhury',
  'Das',
  'Hasan',
  'Haque',
  'Hossain',
  'Islam',
  'Kabir',
  'Karim',
  'Khan',
  'Mahmud',
  'Miah',
  'Molla',
  'Rahman',
  'Roy',
  'Saha',
  'Sarkar',
  'Siddique',
  'Sultana',
  'Talukder',
  'Uddin',
  'Paul',
  'Bhuiyan',
  'Majumder',
] as const;

/** Postgraduate degree options per specialty (all real Bangladeshi/International qualifications). */
const DEGREES: Record<ID, string[]> = {
  medicine: ['FCPS (Medicine)', 'MD (Internal Medicine)', 'MRCP (UK)'],
  cardiology: ['MD (Cardiology)', 'FCPS (Medicine), MD (Cardiology)', 'FACC'],
  nephrology: ['MD (Nephrology)', 'FCPS (Medicine), MD (Nephrology)'],
  neurology: ['MD (Neurology)', 'FCPS (Medicine), MD (Neurology)'],
  gynae: ['FCPS (Obs & Gynae)', 'MS (Obs & Gynae)', 'DGO'],
  paediatrics: ['FCPS (Paediatrics)', 'MD (Paediatrics)', 'DCH'],
  orthopaedics: ['MS (Orthopaedics)', 'D-Ortho', 'FCPS (Surgery)'],
  ent: ['MS (ENT)', 'FCPS (ENT)', 'DLO'],
  dermatology: ['DDV', 'MD (Dermatology)', 'FCPS (Dermatology)'],
  endocrinology: ['MD (Endocrinology)', 'FCPS (Medicine), FACE'],
  oncology: ['FCPS (Radiotherapy)', 'MD (Oncology)'],
  psychiatry: ['MD (Psychiatry)', 'FCPS (Psychiatry)', 'M.Phil (Psychiatry)'],
};

/** Large private hospitals that publicly charge the highest consultation fees. */
const PREMIUM_IDS = new Set([
  'pub-square-hospitals',
  'pub-evercare-hospital-dhaka',
  'pub-united-hospital',
  'pub-evercare-hospital-chattogram',
  'pub-labaid-specialized-hospital',
]);

const SAT_TO_THU: Weekday[] = [6, 0, 1, 2, 3, 4];

function fee(h: Hospital, r: Random): number {
  if (h.ownership === 'government') return 10; // outpatient ticket
  if (PREMIUM_IDS.has(h.id)) return r.pick([1500, 1800, 2000, 2500]);
  if (h.ownership === 'ngo') return r.pick([500, 600, 700, 800, 1000]);
  return r.pick([700, 800, 1000, 1200, 1500]);
}

function schedule(h: Hospital, r: Random): WeeklySlot[] {
  if (h.ownership === 'government') {
    // Morning outpatient sessions, six days a week.
    return SAT_TO_THU.map((day) => ({ day, start: '08:00', end: '13:00', slotMinutes: 10 }));
  }
  // Evening chambers on 3–4 days.
  const days = r.pickMany(SAT_TO_THU, r.int(3, 4)) as Weekday[];
  const start = r.pick(['16:00', '17:00', '18:00']);
  const end = start === '16:00' ? '20:00' : '21:00';
  return days.sort().map((day) => ({ day, start, end, slotMinutes: r.pick([15, 20]) }));
}

function doctorsPerDepartment(h: Hospital): number {
  return h.kind === 'medical-college' || h.kind === 'specialised' ? 2 : 1;
}

export function generateSampleDoctors(hospitals: Hospital[]): Doctor[] {
  const doctors: Doctor[] = [];
  let serial = 10000;

  for (const h of hospitals) {
    const r = seededRandom(h.id);
    for (const dept of h.departments) {
      for (let n = 0; n < doctorsPerDepartment(h); n++) {
        doctors.push({
          id: `gen-${h.id}-${dept.specialtyId}-${n}`,
          name: `Dr. ${r.pick(FIRST_NAMES)} ${r.pick(LAST_NAMES)}`,
          bmdcRegNo: `S-${serial++}`,
          degrees: ['MBBS', r.pick(DEGREES[dept.specialtyId] ?? ['FCPS'])],
          specialtyId: dept.specialtyId,
          experienceYears: r.int(4, 28),
          verified: false,
          source: 'sample',
          chambers: [{ hospitalId: h.id, fee: fee(h, r), schedule: schedule(h, r) }],
        });
      }
    }
  }
  return doctors;
}
