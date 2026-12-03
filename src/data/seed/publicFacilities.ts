/**
 * Real healthcare facilities in Bangladesh, compiled from publicly known
 * information (DGHS facility categories, well-known institutions).
 *
 * IMPORTANT
 *  - Every entry is `verified: false` and `source: 'public'`: names and
 *    locations should be confirmed against the DGHS facility registry
 *    before any public launch.
 *  - Contact details come only from web research (see publicDetails.ts).
 *    Departments are the *typical* set for the facility type, with status
 *    'unknown' until the facility reports them. Doctors are generated as
 *    labelled SAMPLE data (see generators/sampleDoctors.ts).
 *  - District hospitals use the standard name "<District> District Sadar
 *    Hospital"; some are officially called "General Hospital" or "250-bed
 *    Hospital" locally.
 */
import type { Department, Hospital, HospitalKind, ID, Ownership } from '@/domain/types';
import { DISTRICTS_BY_DIVISION, DIVISION_OF } from './geography';
import { PUBLIC_DETAILS } from './publicDetails';

// ---------- Typical departments per facility type ----------

const typical = (...ids: ID[]): Department[] => ids.map((specialtyId) => ({ specialtyId, status: 'unknown' }));

const GENERAL = typical('medicine', 'gynae', 'paediatrics', 'orthopaedics', 'ent');
const TEACHING = typical(
  'medicine',
  'cardiology',
  'nephrology',
  'neurology',
  'gynae',
  'paediatrics',
  'orthopaedics',
  'ent',
  'dermatology',
  'endocrinology',
  'oncology',
  'psychiatry',
);

const DEFAULT_DEPARTMENTS: Record<HospitalKind, Department[]> = {
  'medical-college': TEACHING,
  specialised: [],
  'district-hospital': GENERAL,
  hospital: GENERAL,
  clinic: typical('medicine', 'gynae', 'paediatrics'),
  'medical-center': typical('medicine'),
};

// ---------- Builder ----------

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

interface Entry {
  name: string;
  district: string;
  area: string;
  kind: HospitalKind;
  ownership: Ownership;
  /** Override the typical departments (e.g. for specialised institutes). */
  departments?: ID[];
  hasEmergency?: boolean;
}

function facility(e: Entry): Hospital {
  const division = DIVISION_OF[e.district];
  if (!division) throw new Error(`Unknown district "${e.district}" for ${e.name}`);
  const id = `pub-${slug(e.name)}`;
  const found = PUBLIC_DETAILS[id];
  return {
    id,
    name: e.name,
    kind: e.kind,
    ownership: e.ownership,
    address: { division, district: e.district, area: found?.area ?? e.area, street: found?.street },
    contact: found?.contact ?? {},
    verified: false,
    source: 'public',
    sourceUrls: found?.sourceUrls,
    beds: found?.beds,
    bedChargePerDay: found?.bedChargePerDay,
    bedChargeBasis: found?.bedChargePerDay !== undefined ? 'published' : undefined,
    hasEmergency: e.hasEmergency ?? e.kind !== 'clinic',
    facilities: found?.facilities ?? [],
    departments: e.departments ? typical(...e.departments) : DEFAULT_DEPARTMENTS[e.kind],
  };
}

const gov = (name: string, district: string, area: string, kind: HospitalKind, departments?: ID[]): Entry => ({
  name,
  district,
  area,
  kind,
  ownership: 'government',
  departments,
});

const pvt = (name: string, district: string, area: string, kind: HospitalKind = 'hospital'): Entry => ({
  name,
  district,
  area,
  kind,
  ownership: 'private',
});

const ngo = (
  name: string,
  district: string,
  area: string,
  kind: HospitalKind = 'hospital',
  departments?: ID[],
): Entry => ({
  name,
  district,
  area,
  kind,
  ownership: 'ngo',
  departments,
});

// ---------- Government: one district hospital in each of the 64 districts ----------

const districtHospitals: Entry[] = Object.values(DISTRICTS_BY_DIVISION)
  .flat()
  .map((district) => gov(`${district} District Sadar Hospital`, district, 'Sadar', 'district-hospital'));

// ---------- Government: medical college hospitals ----------

const medicalCollegeHospitals: Entry[] = [
  gov('Dhaka Medical College Hospital', 'Dhaka', 'Bakshibazar', 'medical-college'),
  gov('Sir Salimullah Medical College Mitford Hospital', 'Dhaka', 'Mitford', 'medical-college'),
  gov('Shaheed Suhrawardy Medical College Hospital', 'Dhaka', 'Sher-e-Bangla Nagar', 'medical-college'),
  gov('Mugda Medical College Hospital', 'Dhaka', 'Mugda', 'medical-college'),
  gov('Kurmitola General Hospital', 'Dhaka', 'Kurmitola', 'hospital'),
  gov('Shaheed Tajuddin Ahmad Medical College Hospital', 'Gazipur', 'Gazipur Sadar', 'medical-college'),
  gov('Chattogram Medical College Hospital', 'Chattogram', 'Panchlaish', 'medical-college'),
  gov('Cumilla Medical College Hospital', 'Cumilla', 'Kuchaitoli', 'medical-college'),
  gov("Cox's Bazar Medical College Hospital", "Cox's Bazar", 'Sadar', 'medical-college'),
  gov('Abdul Malek Ukil Medical College Hospital', 'Noakhali', 'Maijdee', 'medical-college'),
  gov('Rangamati Medical College Hospital', 'Rangamati', 'Sadar', 'medical-college'),
  gov('Rajshahi Medical College Hospital', 'Rajshahi', 'Laxmipur', 'medical-college'),
  gov('Shaheed Ziaur Rahman Medical College Hospital', 'Bogura', 'Sadar', 'medical-college'),
  gov('Pabna Medical College Hospital', 'Pabna', 'Sadar', 'medical-college'),
  gov('Shaheed M. Monsur Ali Medical College Hospital', 'Sirajganj', 'Sadar', 'medical-college'),
  gov('Khulna Medical College Hospital', 'Khulna', 'Boyra', 'medical-college'),
  gov('Jashore Medical College Hospital', 'Jashore', 'Sadar', 'medical-college'),
  gov('Kushtia Medical College Hospital', 'Kushtia', 'Sadar', 'medical-college'),
  gov('Satkhira Medical College Hospital', 'Satkhira', 'Sadar', 'medical-college'),
  gov('Sher-e-Bangla Medical College Hospital', 'Barishal', 'Band Road', 'medical-college'),
  gov('Patuakhali Medical College Hospital', 'Patuakhali', 'Sadar', 'medical-college'),
  gov('Sylhet MAG Osmani Medical College Hospital', 'Sylhet', 'Kajolshah', 'medical-college'),
  gov('Rangpur Medical College Hospital', 'Rangpur', 'Dhap', 'medical-college'),
  gov('M Abdur Rahim Medical College Hospital', 'Dinajpur', 'Sadar', 'medical-college'),
  gov('Mymensingh Medical College Hospital', 'Mymensingh', 'Charpara', 'medical-college'),
  gov('Faridpur Medical College Hospital', 'Faridpur', 'Sadar', 'medical-college'),
  gov('Shahid Syed Nazrul Islam Medical College Hospital', 'Kishoreganj', 'Sadar', 'medical-college'),
];

// ---------- Government: national specialised institutes ----------

const specialisedInstitutes: Entry[] = [
  gov('Bangladesh Medical University Hospital (formerly BSMMU)', 'Dhaka', 'Shahbag', 'medical-college'),
  gov('National Institute of Cardiovascular Diseases (NICVD)', 'Dhaka', 'Sher-e-Bangla Nagar', 'specialised', [
    'cardiology',
  ]),
  gov('National Institute of Neurosciences & Hospital', 'Dhaka', 'Sher-e-Bangla Nagar', 'specialised', ['neurology']),
  gov('National Institute of Kidney Diseases & Urology', 'Dhaka', 'Sher-e-Bangla Nagar', 'specialised', ['nephrology']),
  gov('National Institute of Mental Health & Hospital', 'Dhaka', 'Sher-e-Bangla Nagar', 'specialised', ['psychiatry']),
  gov(
    'National Institute of Traumatology & Orthopaedic Rehabilitation (NITOR)',
    'Dhaka',
    'Sher-e-Bangla Nagar',
    'specialised',
    ['orthopaedics'],
  ),
  gov('National Institute of Cancer Research & Hospital', 'Dhaka', 'Mohakhali', 'specialised', ['oncology']),
  gov('National Institute of Diseases of the Chest & Hospital', 'Dhaka', 'Mohakhali', 'specialised', ['medicine']),
  gov('National Institute of ENT', 'Dhaka', 'Tejgaon', 'specialised', ['ent']),
  gov('Bangladesh Shishu Hospital & Institute', 'Dhaka', 'Sher-e-Bangla Nagar', 'specialised', ['paediatrics']),
];

// ---------- Non-government: private hospitals ----------

const privateHospitals: Entry[] = [
  pvt('Square Hospitals', 'Dhaka', 'Panthapath'),
  pvt('Evercare Hospital Dhaka', 'Dhaka', 'Bashundhara'),
  pvt('United Hospital', 'Dhaka', 'Gulshan'),
  pvt('Labaid Specialized Hospital', 'Dhaka', 'Dhanmondi'),
  pvt('Ibn Sina Hospital', 'Dhaka', 'Dhanmondi'),
  pvt('Popular Medical College Hospital', 'Dhaka', 'Dhanmondi', 'medical-college'),
  pvt('Green Life Medical College Hospital', 'Dhaka', 'Green Road', 'medical-college'),
  pvt('Anwer Khan Modern Medical College Hospital', 'Dhaka', 'Dhanmondi', 'medical-college'),
  pvt('Bangladesh Specialized Hospital', 'Dhaka', 'Shyamoli'),
  pvt('Universal Medical College Hospital', 'Dhaka', 'Mohakhali', 'medical-college'),
  pvt('Enam Medical College Hospital', 'Dhaka', 'Savar', 'medical-college'),
  pvt('Tairunnessa Memorial Medical College Hospital', 'Gazipur', 'Tongi', 'medical-college'),
  pvt('Evercare Hospital Chattogram', 'Chattogram', 'Anannya R/A'),
  pvt('Park View Hospital', 'Chattogram', 'Panchlaish'),
  pvt('Max Hospital & Diagnostic', 'Chattogram', 'Mehedibag'),
  pvt('Imperial Hospital', 'Chattogram', 'Pahartali'),
  pvt('Eastern Medical College Hospital', 'Cumilla', 'Kabila', 'medical-college'),
  pvt('Jalalabad Ragib-Rabeya Medical College Hospital', 'Sylhet', 'Pathantula', 'medical-college'),
  pvt('North East Medical College Hospital', 'Sylhet', 'Sheikhghat', 'medical-college'),
  pvt('Mount Adora Hospital', 'Sylhet', 'Akhalia'),
  pvt('Islami Bank Medical College Hospital', 'Rajshahi', 'Naodapara', 'medical-college'),
  pvt('Gazi Medical College Hospital', 'Khulna', 'Sonadanga', 'medical-college'),
  pvt('Khulna City Medical College Hospital', 'Khulna', 'Khan Jahan Ali Road', 'medical-college'),
  pvt('Prime Medical College Hospital', 'Rangpur', 'Pirjabad', 'medical-college'),
  pvt('Community Based Medical College Hospital', 'Mymensingh', 'Winnerpar', 'medical-college'),
  pvt('Rahat Anwar Hospital', 'Barishal', 'Band Road'),
  pvt('Kumudini Hospital', 'Tangail', 'Mirzapur'),
];

// ---------- Non-government: NGO / trust / autonomous ----------

const ngoHospitals: Entry[] = [
  ngo('BIRDEM General Hospital', 'Dhaka', 'Shahbag', 'hospital', [
    'endocrinology',
    'medicine',
    'cardiology',
    'nephrology',
  ]),
  ngo('Holy Family Red Crescent Medical College Hospital', 'Dhaka', 'Eskaton', 'medical-college'),
  ngo('Ad-din Women’s Medical College Hospital', 'Dhaka', 'Moghbazar', 'medical-college'),
  ngo('Ahsania Mission Cancer & General Hospital', 'Dhaka', 'Uttara', 'hospital', ['oncology', 'medicine']),
  ngo('icddr,b Dhaka Hospital', 'Dhaka', 'Mohakhali', 'specialised', ['medicine', 'paediatrics']),
  ngo('Centre for the Rehabilitation of the Paralysed (CRP)', 'Dhaka', 'Savar', 'specialised', [
    'orthopaedics',
    'neurology',
  ]),
  ngo('TMSS Medical College & Rafatullah Community Hospital', 'Bogura', 'Thengamara', 'medical-college'),
];

export const publicFacilities: Hospital[] = [
  ...districtHospitals,
  ...medicalCollegeHospitals,
  ...specialisedInstitutes,
  ...privateHospitals,
  ...ngoHospitals,
].map(facility);
