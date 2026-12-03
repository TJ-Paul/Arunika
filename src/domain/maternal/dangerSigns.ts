/**
 * Danger signs that need urgent care, based on WHO / UNICEF guidance used in
 * Bangladesh's maternal and newborn programmes (pregnancy danger signs and the
 * IMNCI newborn danger signs). Any one of these → go to a hospital now.
 *
 * Bangla wording should be reviewed by a native-speaking clinician before launch.
 */
export interface DangerSign {
  id: string;
  en: string;
  bn: string;
}

export const PREGNANCY_DANGER_SIGNS: DangerSign[] = [
  { id: 'bleeding', en: 'Bleeding from the vagina', bn: 'যোনিপথে রক্তপাত' },
  { id: 'headache', en: 'Severe headache or blurred vision', bn: 'তীব্র মাথাব্যথা বা চোখে ঝাপসা দেখা' },
  { id: 'fits', en: 'Fits (convulsions) or fainting', bn: 'খিঁচুনি বা অজ্ঞান হয়ে যাওয়া' },
  { id: 'fever', en: 'High fever', bn: 'বেশি জ্বর' },
  { id: 'abdominal-pain', en: 'Severe pain in the belly', bn: 'পেটে তীব্র ব্যথা' },
  { id: 'breathing', en: 'Fast or difficult breathing', bn: 'দ্রুত বা কষ্ট করে শ্বাস নেওয়া' },
  { id: 'swelling', en: 'Swelling of face, hands or feet', bn: 'মুখ, হাত বা পা ফুলে যাওয়া' },
  { id: 'movement', en: 'Baby moving less or not at all', bn: 'গর্ভের শিশু কম নড়াচড়া করছে বা একদম নড়ছে না' },
  { id: 'waters', en: 'Water breaks before labour pains start', bn: 'প্রসব ব্যথার আগেই পানি ভেঙে যাওয়া' },
  { id: 'labour-long', en: 'Labour pain for more than 12 hours', bn: '১২ ঘণ্টার বেশি প্রসব ব্যথা' },
];

export const NEWBORN_DANGER_SIGNS: DangerSign[] = [
  { id: 'not-feeding', en: 'Not feeding well or unable to suck', bn: 'ঠিকমতো দুধ খেতে না পারা বা চুষতে না পারা' },
  { id: 'fits', en: 'Fits (convulsions)', bn: 'খিঁচুনি' },
  {
    id: 'fast-breathing',
    en: 'Fast breathing (60 or more breaths a minute)',
    bn: 'দ্রুত শ্বাস (মিনিটে ৬০ বা তার বেশি)',
  },
  { id: 'chest-indrawing', en: 'Chest pulls in when breathing', bn: 'শ্বাস নেওয়ার সময় বুক ভেতরে দেবে যাওয়া' },
  { id: 'temperature', en: 'Feels hot (fever) or very cold', bn: 'শরীর গরম (জ্বর) বা খুব ঠান্ডা' },
  { id: 'no-movement', en: 'Moves only when touched, or not at all', bn: 'ছুঁলে তবেই নড়ে, বা একদম নড়ে না' },
  { id: 'jaundice', en: 'Yellow palms or soles', bn: 'হাতের তালু বা পায়ের তলা হলুদ' },
  { id: 'cord', en: 'Red or pus-filled umbilical cord', bn: 'নাভি লাল হয়ে যাওয়া বা পুঁজ' },
];
