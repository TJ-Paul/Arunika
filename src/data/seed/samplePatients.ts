/**
 * Five SAMPLE patients, pre-loaded so every feature has something to show:
 * visits and prescriptions, allergies (with a conflict to trigger the
 * warning), check-ups (overdue / due soon), daily medicines, measurements,
 * food / exercise / water / mood logs, a pregnancy and a baby.
 *
 * Fictional people. Dates are built relative to "today" so the data always
 * looks current. Mobile numbers use the 01700-00000x pattern and are
 * placeholders, not real contacts.
 */
import { EMPTY_HEALTH_RECORD, type HealthRecord, type Mood } from '@/domain/health/types';
import { EMPTY_MATERNAL_RECORD, type MaternalRecord } from '@/domain/maternal/types';
import type { FamilyLink } from '@/domain/family/family';
import type { PatientProfile } from '@/domain/types';
import { addDays, type ISODate } from '@/lib/dates';

export interface SamplePatient {
  profile: PatientProfile;
  /** One line shown in the patient switcher. */
  summary: { en: string; bn: string };
  health: HealthRecord;
  maternal: MaternalRecord;
}

/** Ticks every scheduled dose of these medicines for the past `days` days, skipping a few for realism. */
function takenDoses(today: ISODate, meds: { id: string; times: string[] }[], days: number, skipEvery = 5) {
  const out: HealthRecord['dosesTaken'] = [];
  let n = 0;
  for (let i = 1; i <= days; i++) {
    const date = addDays(today, -i);
    for (const m of meds)
      for (const time of m.times) if (++n % skipEvery !== 0) out.push({ medicationId: m.id, date, time });
  }
  return out;
}

const demoGrant = (code: string) => ({
  code,
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
  canAddVisit: true,
});

const moods = (today: ISODate, values: Mood[]) =>
  values.map((mood, i) => ({ date: addDays(today, i - values.length + 1), mood }));

export function buildSamplePatients(today: ISODate): SamplePatient[] {
  const d = (offset: number) => addDays(today, offset);

  // 1. Karim — diabetes + high BP, penicillin allergy, overdue check-up.
  const karimMeds = [
    { id: 'med_karim_metformin', name: 'Metformin', dose: '500 mg', times: ['08:00', '21:00'], startOn: d(-400) },
    { id: 'med_karim_amlodipine', name: 'Amlodipine', dose: '5 mg', times: ['08:00'], startOn: d(-200) },
  ];
  const karim: SamplePatient = {
    profile: {
      id: 'pt_sample_karim',
      gender: 'male',
      name: 'Abdul Karim',
      phone: '01700000001',
      dob: '1974-03-12',
      bloodGroup: 'B+',
      emergencyContact: { name: 'Salma Karim', phone: '01700000011' },
    },
    summary: {
      en: '52 · diabetes, high BP · cares for his father Hamid',
      bn: '৫২ · ডায়াবেটিস, উচ্চ রক্তচাপ · বাবা হামিদের দেখাশোনা করেন',
    },
    maternal: EMPTY_MATERNAL_RECORD,
    health: {
      ...EMPTY_HEALTH_RECORD,
      importedFromProfile: true,
      // Demo doctor-access code, valid for 30 days after the samples load.
      grants: [demoGrant('111111')],
      allergies: [
        { id: 'alg_k1', substance: 'Penicillin', reaction: 'Swelling, breathing trouble', severity: 'severe' },
      ],
      conditions: [
        { id: 'cond_k1', name: 'Type 2 diabetes', since: '2019-06-01' },
        { id: 'cond_k2', name: 'High blood pressure', since: '2024-02-01' },
      ],
      visits: [
        {
          id: 'mv_k1',
          date: d(-95),
          doctorName: 'Dr. Mahmud Hasan',
          facility: 'Dhaka Medical College Hospital',
          reason: 'Diabetes follow-up',
          diagnosis: 'Type 2 diabetes, HbA1c 7.8%',
          prescription: [{ medicine: 'Metformin', dose: '500 mg', frequency: '1+0+1', durationDays: 90 }],
          tests: 'HbA1c, fasting sugar, creatinine',
          followUp: d(-5),
          recordedBy: 'patient',
        },
        {
          id: 'mv_k2',
          date: d(-40),
          doctorName: 'Dr. Mahmud Hasan',
          facility: 'Chamber, Dhanmondi',
          reason: 'Headache, high BP at home',
          diagnosis: 'Hypertension stage 1',
          prescription: [{ medicine: 'Amlodipine', dose: '5 mg', frequency: '1+0+0', durationDays: 30 }],
          notes: 'Less salt. Walk 30 minutes daily.',
          recordedBy: 'patient',
        },
        {
          id: 'mv_k3',
          date: d(-12),
          doctorName: 'Dr. Mahmud Hasan',
          facility: 'Chamber, Dhanmondi',
          reason: 'Sore throat and fever',
          diagnosis: 'Acute pharyngitis',
          prescription: [
            { medicine: 'Azithromycin', dose: '500 mg', frequency: '1+0+0', durationDays: 3 },
            { medicine: 'Paracetamol', dose: '500 mg', frequency: '1+1+1', durationDays: 3 },
          ],
          notes: 'Penicillin avoided because of allergy.',
          recordedBy: 'doctor',
        },
      ],
      checkups: [
        {
          id: 'chk_k1',
          title: 'Diabetes check (HbA1c)',
          intervalMonths: 3,
          specialtyId: 'endocrinology',
          lastDone: d(-100),
          startOn: d(-400),
        },
        {
          id: 'chk_k2',
          title: 'Eye check-up',
          intervalMonths: 6,
          searchHint: 'eye',
          lastDone: d(-175),
          startOn: d(-400),
        },
        {
          id: 'chk_k3',
          title: 'Blood pressure check',
          intervalMonths: 3,
          specialtyId: 'medicine',
          lastDone: d(-40),
          startOn: d(-200),
        },
      ],
      medications: karimMeds,
      dosesTaken: takenDoses(today, karimMeds, 7),
      measurements: [
        { id: 'ms_k1', date: d(-60), weightKg: 81, heightCm: 168, bpSystolic: 148, bpDiastolic: 94, sugar: 9.2 },
        { id: 'ms_k2', date: d(-30), weightKg: 79.5, bpSystolic: 142, bpDiastolic: 90, sugar: 8.1 },
        { id: 'ms_k3', date: d(-2), weightKg: 78.4, bpSystolic: 136, bpDiastolic: 86, sugar: 7.4 },
      ],
      exercise: [
        { id: 'ex_k1', date: d(0), kind: 'Morning walk', minutes: 20 },
        { id: 'ex_k2', date: d(-1), kind: 'Morning walk', minutes: 35 },
      ],
      food: [
        {
          id: 'food_k1',
          date: d(0),
          meal: 'breakfast',
          item: 'Two roti, mixed vegetables, tea without sugar',
          kcal: 320,
        },
        { id: 'food_k2', date: d(0), meal: 'lunch', item: 'Rice (1 cup), dal, rui fish curry, salad', kcal: 560 },
      ],
      water: { [d(0)]: 4, [d(-1)]: 7 },
      moods: moods(today, [3, 4, 3, 4, 4]),
      fitness: { goal: 'lose', targetWeightKg: 72, activity: 'low', daysPerWeek: 3, startedOn: d(-20) },
      workoutsDone: [],
      savedTips: ['salt', 'walk-after-meal'],
      accessLog: [{ at: `${d(-12)}T11:20:00`, code: '482915', doctorName: 'Dr. Mahmud Hasan', action: 'added-visit' }],
    },
  };

  // 2. Rahima — pregnant, ~24 weeks, mild anaemia.
  const rahimaMeds = [
    { id: 'med_rahima_iron', name: 'Iron + Folic acid', dose: '1 tablet', times: ['14:00'], startOn: d(-110) },
    { id: 'med_rahima_calcium', name: 'Calcium', dose: '500 mg', times: ['21:00'], startOn: d(-60) },
  ];
  const lmp = d(-24 * 7 - 3);
  const rahima: SamplePatient = {
    profile: {
      id: 'pt_sample_rahima',
      gender: 'female',
      name: 'Rahima Begum',
      phone: '01700000002',
      dob: '1998-08-20',
      bloodGroup: 'O+',
      emergencyContact: { name: 'Tanvir Ahmed', phone: '01700000005' },
    },
    summary: { en: '28 · pregnant, week 24 · wife of Tanvir', bn: '২৮ · গর্ভবতী, ২৪তম সপ্তাহ · তানভীরের স্ত্রী' },
    maternal: {
      ...EMPTY_MATERNAL_RECORD,
      pregnancies: [{ id: 'preg_rahima', lmp, edd: addDays(lmp, 280) }],
      visits: [
        {
          id: 'anc_r1',
          pregnancyId: 'preg_rahima',
          kind: 'anc',
          date: d(-110),
          bpSystolic: 110,
          bpDiastolic: 70,
          weightKg: 52,
          hb: 11.4,
        },
        {
          id: 'anc_r2',
          pregnancyId: 'preg_rahima',
          kind: 'anc',
          date: d(-30),
          bpSystolic: 118,
          bpDiastolic: 76,
          weightKg: 56,
          hb: 10.4,
          notes: 'Mild anaemia — iron continued.',
        },
      ],
    },
    health: {
      ...EMPTY_HEALTH_RECORD,
      importedFromProfile: true,
      // Demo doctor-access code, valid for 30 days after the samples load.
      grants: [demoGrant('222222')],
      visits: [
        {
          id: 'mv_r1',
          date: d(-30),
          doctorName: 'Dr. Farhana Rahman',
          facility: 'Azimpur Maternity Centre',
          reason: 'Antenatal check-up (ANC 2)',
          diagnosis: 'Normal pregnancy, mild anaemia (Hb 10.4)',
          prescription: [
            { medicine: 'Iron + Folic acid', dose: '1 tablet', frequency: '0+1+0', durationDays: 90 },
            { medicine: 'Calcium', dose: '500 mg', frequency: '0+0+1', durationDays: 90 },
          ],
          tests: 'Ultrasound, CBC, urine',
          followUp: d(12),
          recordedBy: 'patient',
        },
      ],
      checkups: [{ id: 'chk_r1', title: 'Dental check-up', intervalMonths: 6, searchHint: 'dental', startOn: d(9) }],
      medications: rahimaMeds,
      dosesTaken: takenDoses(today, rahimaMeds, 7, 7),
      measurements: [
        { id: 'ms_r1', date: d(-110), weightKg: 52, heightCm: 155 },
        { id: 'ms_r2', date: d(-30), weightKg: 56, bpSystolic: 118, bpDiastolic: 76 },
      ],
      food: [{ id: 'food_r1', date: d(0), meal: 'breakfast', item: 'Egg, roti, banana, milk', kcal: 450 }],
      exercise: [{ id: 'ex_r1', date: d(0), kind: 'Gentle walk', minutes: 15 }],
      water: { [d(0)]: 6 },
      moods: moods(today, [4, 4, 5, 4]),
      savedTips: ['water-morning'],
    },
  };

  // 3. Nusrat — mother of an 8-month-old, asthma, sulfa allergy, low mood lately.
  const babyDob = d(-245);
  const nusratMeds = [
    {
      id: 'med_nusrat_inhaler',
      name: 'Salbutamol inhaler',
      dose: '2 puffs',
      times: ['08:00', '20:00'],
      startOn: d(-300),
    },
  ];
  const nusrat: SamplePatient = {
    profile: {
      id: 'pt_sample_nusrat',
      gender: 'female',
      name: 'Nusrat Jahan',
      phone: '01700000003',
      dob: '1995-01-05',
      bloodGroup: 'A+',
      emergencyContact: { name: 'Imran Hasan', phone: '01700000013' },
    },
    summary: { en: '31 · baby 8 months, asthma · Karim’s daughter', bn: '৩১ · ৮ মাসের শিশু, হাঁপানি · করিমের মেয়ে' },
    maternal: {
      ...EMPTY_MATERNAL_RECORD,
      pregnancies: [{ id: 'preg_nusrat', lmp: addDays(babyDob, -275), edd: addDays(babyDob, 5), endedOn: babyDob }],
      children: [
        { id: 'child_ayaan', name: 'Ayaan', dob: babyDob, sex: 'male', birthWeightKg: 3.1, pregnancyId: 'preg_nusrat' },
      ],
      childMeds: [
        {
          id: 'cmed_ayaan_vitd',
          childId: 'child_ayaan',
          name: 'Vitamin D drops',
          dose: '400 IU (1 drop)',
          times: ['09:00'],
          startOn: d(-200),
        },
        {
          id: 'cmed_ayaan_zinc',
          childId: 'child_ayaan',
          name: 'Zinc syrup',
          dose: '5 ml',
          times: ['10:00', '18:00'],
          startOn: d(-3),
          endOn: d(7),
          notes: 'For diarrhoea, 10 days',
        },
      ],
      childDosesTaken: [
        { medicationId: 'cmed_ayaan_vitd', date: d(-1), time: '09:00' },
        { medicationId: 'cmed_ayaan_zinc', date: d(-1), time: '10:00' },
        { medicationId: 'cmed_ayaan_zinc', date: d(-1), time: '18:00' },
      ],
      growth: [
        { id: 'gr_1', childId: 'child_ayaan', date: babyDob, weightKg: 3.1 },
        { id: 'gr_2', childId: 'child_ayaan', date: addDays(babyDob, 60), weightKg: 5.4 },
        { id: 'gr_3', childId: 'child_ayaan', date: addDays(babyDob, 120), weightKg: 6.6 },
        { id: 'gr_4', childId: 'child_ayaan', date: addDays(babyDob, 210), weightKg: 7.9 },
      ],
      doses: [
        'bcg',
        'penta-1',
        'opv-1',
        'pcv-1',
        'fipv-1',
        'penta-2',
        'opv-2',
        'pcv-2',
        'penta-3',
        'opv-3',
        'fipv-2',
        'pcv-3',
      ].map((doseId, i) => ({
        childId: 'child_ayaan',
        doseId,
        givenOn: addDays(babyDob, i === 0 ? 1 : 42 + Math.floor((i - 1) / 4) * 28),
      })),
    },
    health: {
      ...EMPTY_HEALTH_RECORD,
      importedFromProfile: true,
      // Demo doctor-access code, valid for 30 days after the samples load.
      grants: [demoGrant('333333')],
      allergies: [{ id: 'alg_n1', substance: 'Sulfa', reaction: 'Skin rash', severity: 'moderate' }],
      conditions: [{ id: 'cond_n1', name: 'Asthma', since: '2008-01-01' }],
      visits: [
        {
          id: 'mv_n1',
          date: d(-20),
          doctorName: 'Dr. Mahmud Hasan',
          facility: 'Chattogram Medical College Hospital',
          reason: 'Wheezing at night',
          diagnosis: 'Asthma, partly controlled',
          prescription: [{ medicine: 'Salbutamol inhaler', dose: '2 puffs', frequency: '1+0+1' }],
          recordedBy: 'patient',
        },
      ],
      checkups: [
        {
          id: 'chk_n1',
          title: 'Full body check-up',
          intervalMonths: 12,
          specialtyId: 'medicine',
          lastDone: d(-300),
          startOn: d(-400),
        },
      ],
      medications: nusratMeds,
      dosesTaken: takenDoses(today, nusratMeds, 7, 3),
      measurements: [{ id: 'ms_n1', date: d(-20), weightKg: 61, heightCm: 158, bpSystolic: 112, bpDiastolic: 72 }],
      food: [{ id: 'food_n1', date: d(0), meal: 'breakfast', item: 'Ruti, egg, tea', kcal: 380 }],
      exercise: [{ id: 'ex_n1', date: d(-1), kind: 'Walk with the pram', minutes: 20 }],
      fitness: { goal: 'fit', activity: 'low', daysPerWeek: 3, startedOn: d(-10) },
      workoutsDone: [],
      water: { [d(0)]: 3 },
      // Several low days in a row: shows the "talk to someone" note on the Mind page.
      moods: moods(today, [3, 2, 2, 1, 2]),
      savedTips: ['talk', 'breathing'],
    },
  };

  // 4. Abdul Hamid — 67, heart disease, codeine allergy, many medicines.
  const hamidMeds = [
    { id: 'med_hamid_atorva', name: 'Atorvastatin', dose: '20 mg', times: ['21:00'], startOn: d(-700) },
    { id: 'med_hamid_clopi', name: 'Clopidogrel', dose: '75 mg', times: ['14:00'], startOn: d(-700) },
    { id: 'med_hamid_bisop', name: 'Bisoprolol', dose: '2.5 mg', times: ['08:00'], startOn: d(-700) },
    { id: 'med_hamid_omep', name: 'Omeprazole', dose: '20 mg', times: ['07:30'], startOn: d(-60), endOn: d(20) },
  ];
  const hamid: SamplePatient = {
    profile: {
      id: 'pt_sample_hamid',
      gender: 'male',
      name: 'Abdul Hamid',
      phone: '01700000004',
      dob: '1944-02-18',
      bloodGroup: 'AB+',
      emergencyContact: { name: 'Abdul Karim', phone: '01700000001' },
    },
    summary: {
      en: '82 · heart disease, 4 daily medicines · Karim’s father',
      bn: '৮২ · হৃদরোগ, প্রতিদিন ৪টি ওষুধ · করিমের বাবা',
    },
    maternal: EMPTY_MATERNAL_RECORD,
    health: {
      ...EMPTY_HEALTH_RECORD,
      importedFromProfile: true,
      // Demo doctor-access code, valid for 30 days after the samples load.
      grants: [demoGrant('444444')],
      allergies: [{ id: 'alg_h1', substance: 'Codeine', reaction: 'Vomiting, dizziness', severity: 'moderate' }],
      conditions: [
        { id: 'cond_h1', name: 'Coronary heart disease (stent 2024)', since: '2024-05-10' },
        { id: 'cond_h2', name: 'High cholesterol', since: '2020-01-01' },
      ],
      visits: [
        {
          id: 'mv_h1',
          date: d(-150),
          doctorName: 'Dr. Anwar Hossain',
          facility: 'National Institute of Cardiovascular Diseases',
          reason: 'Cardiology follow-up after stent',
          diagnosis: 'Stable after PCI',
          prescription: [
            { medicine: 'Atorvastatin', dose: '20 mg', frequency: '0+0+1' },
            { medicine: 'Clopidogrel', dose: '75 mg', frequency: '0+1+0' },
            { medicine: 'Bisoprolol', dose: '2.5 mg', frequency: '1+0+0' },
          ],
          tests: 'ECG, lipid profile, echo',
          followUp: d(30),
          recordedBy: 'doctor',
        },
        {
          id: 'mv_h2',
          date: d(-60),
          doctorName: 'Dr. Mahmud Hasan',
          facility: 'Chamber, Mirpur',
          reason: 'Acidity, stomach pain',
          diagnosis: 'Gastritis',
          prescription: [{ medicine: 'Omeprazole', dose: '20 mg', frequency: '1+0+0', durationDays: 80 }],
          recordedBy: 'patient',
        },
      ],
      checkups: [
        {
          id: 'chk_h1',
          title: 'Heart check-up (ECG, echo)',
          intervalMonths: 6,
          specialtyId: 'cardiology',
          lastDone: d(-150),
          startOn: d(-700),
        },
        {
          id: 'chk_h2',
          title: 'Eye check-up',
          intervalMonths: 12,
          searchHint: 'eye',
          lastDone: d(-380),
          startOn: d(-700),
        },
      ],
      medications: hamidMeds,
      dosesTaken: [
        ...takenDoses(today, hamidMeds, 7, 6),
        { medicationId: 'med_hamid_omep', date: d(0), time: '07:30' },
        { medicationId: 'med_hamid_bisop', date: d(0), time: '08:00' },
      ],
      measurements: [
        { id: 'ms_h1', date: d(-150), weightKg: 66, heightCm: 165, bpSystolic: 128, bpDiastolic: 80 },
        { id: 'ms_h2', date: d(-7), weightKg: 65, bpSystolic: 124, bpDiastolic: 78 },
      ],
      exercise: [{ id: 'ex_h1', date: d(0), kind: 'Walk in the park', minutes: 30 }],
      water: { [d(0)]: 5 },
      moods: moods(today, [4, 3, 4]),
    },
  };

  // 5. Tanvir — 24, no illness, overweight: shows the BMI plan and habit tracking.
  const tanvir: SamplePatient = {
    profile: {
      id: 'pt_sample_tanvir',
      gender: 'male',
      name: 'Tanvir Ahmed',
      phone: '01700000005',
      dob: '2002-07-14',
      bloodGroup: 'O-',
      emergencyContact: { name: 'Rahima Begum', phone: '01700000002' },
    },
    summary: {
      en: '24 · fitness plan to lose weight · Rahima’s husband',
      bn: '২৪ · ওজন কমানোর ফিটনেস প্ল্যান · রহিমার স্বামী',
    },
    maternal: EMPTY_MATERNAL_RECORD,
    health: {
      ...EMPTY_HEALTH_RECORD,
      importedFromProfile: true,
      // Demo doctor-access code, valid for 30 days after the samples load.
      grants: [demoGrant('555555')],
      allergies: [{ id: 'alg_t1', substance: 'Peanuts', reaction: 'Itching', severity: 'mild' }],
      visits: [
        {
          id: 'mv_t1',
          date: d(-200),
          doctorName: 'Dr. Mahmud Hasan',
          facility: 'University Medical Centre',
          reason: 'Annual check-up',
          diagnosis: 'Overweight; blood tests normal',
          tests: 'CBC, fasting sugar, lipid profile',
          notes: 'Advised exercise and less fast food.',
          prescription: [],
          recordedBy: 'patient',
        },
      ],
      checkups: [
        {
          id: 'chk_t1',
          title: 'Full body check-up',
          intervalMonths: 12,
          specialtyId: 'medicine',
          lastDone: d(-200),
          startOn: d(-400),
        },
      ],
      measurements: [
        { id: 'ms_t1', date: d(-90), weightKg: 88, heightCm: 172 },
        { id: 'ms_t2', date: d(-45), weightKg: 87 },
        { id: 'ms_t3', date: d(-1), weightKg: 85.5, bpSystolic: 122, bpDiastolic: 80 },
      ],
      food: [
        { id: 'food_t1', date: d(0), meal: 'breakfast', item: 'Paratha, egg, tea with sugar', kcal: 520 },
        { id: 'food_t2', date: d(0), meal: 'lunch', item: 'Chicken biryani', kcal: 750 },
        { id: 'food_t3', date: d(0), meal: 'snack', item: 'Singara (2)', kcal: 300 },
      ],
      exercise: [
        { id: 'ex_t1', date: d(0), kind: 'Running', minutes: 25 },
        { id: 'ex_t2', date: d(-1), kind: 'Football', minutes: 50 },
        { id: 'ex_t3', date: d(-2), kind: 'Walking', minutes: 30 },
      ],
      water: { [d(0)]: 5, [d(-1)]: 8 },
      moods: moods(today, [5, 4, 4, 5, 4, 3, 4]),
      savedTips: ['sugary-drinks', 'stairs', 'half-plate'],
      fitness: { goal: 'lose', targetWeightKg: 74, activity: 'medium', daysPerWeek: 5, startedOn: d(-45) },
      workoutsDone: [-1, -2, -3, -4, -6, -7].flatMap((o) =>
        ['walk', 'skip', 'stretch', 'squat', 'lunge', 'plank', 'pushup', 'dip', 'situp', 'jog'].map((itemId) => ({
          date: d(o),
          itemId,
        })),
      ),
    },
  };

  return [karim, rahima, nusrat, hamid, tanvir];
}

/**
 * Sample family links: Tanvir and Rahima are married (he follows her
 * pregnancy). One family: Hamid (82) → his son Karim, who tracks his health →
 * Karim's children Tanvir and Nusrat; Rahima is Tanvir's wife and has asked
 * to connect with Nusrat as her sister.
 */
export function buildSampleFamily(): FamilyLink[] {
  return [
    {
      id: 'fam_sample_tanvir_rahima',
      fromId: 'pt_sample_tanvir',
      toId: 'pt_sample_rahima',
      relation: 'spouse',
      status: 'accepted',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'fam_sample_nusrat_karim',
      fromId: 'pt_sample_nusrat',
      toId: 'pt_sample_karim',
      relation: 'parent',
      status: 'accepted',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      // Karim keeps an eye on his 82-year-old father's medicines and check-ups.
      id: 'fam_sample_karim_hamid',
      fromId: 'pt_sample_karim',
      toId: 'pt_sample_hamid',
      relation: 'parent',
      status: 'accepted',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'fam_sample_tanvir_karim',
      fromId: 'pt_sample_tanvir',
      toId: 'pt_sample_karim',
      relation: 'parent',
      status: 'accepted',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      // Rahima (pregnant) is Karim's daughter-in-law: Tanvir's wife.
      id: 'fam_sample_karim_rahima',
      fromId: 'pt_sample_karim',
      toId: 'pt_sample_rahima',
      relation: 'other',
      status: 'accepted',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      // Waiting for Nusrat to accept, so the request card shows.
      id: 'fam_sample_rahima_nusrat',
      fromId: 'pt_sample_rahima',
      toId: 'pt_sample_nusrat',
      relation: 'sibling',
      status: 'pending',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ];
}
