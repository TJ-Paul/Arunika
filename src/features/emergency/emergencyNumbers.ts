/**
 * National emergency and health helpline numbers in Bangladesh.
 * Verify these are current before launch.
 */
export interface EmergencyNumber {
  number: string;
  name: string;
  nameBn: string;
  description: string;
  /** Bangla version of `description`, shown in Bangla mode. */
  descriptionBn: string;
}

export const EMERGENCY_NUMBERS: EmergencyNumber[] = [
  {
    number: '999',
    name: 'National Emergency Service',
    nameBn: 'জাতীয় জরুরি সেবা',
    description: 'Ambulance, police and fire service — free, 24/7.',
    descriptionBn: 'অ্যাম্বুলেন্স, পুলিশ ও ফায়ার সার্ভিস — বিনা খরচে, ২৪ ঘণ্টা।',
  },
  {
    number: '16263',
    name: 'Shasthya Batayon (Health Helpline)',
    nameBn: 'স্বাস্থ্য বাতায়ন',
    description: 'Free medical advice from doctors over the phone, 24/7.',
    descriptionBn: 'ফোনে ডাক্তারের কাছ থেকে বিনা খরচে চিকিৎসা পরামর্শ, ২৪ ঘণ্টা।',
  },
  {
    number: '109',
    name: 'Women & Children Helpline',
    nameBn: 'নারী ও শিশু নির্যাতন প্রতিরোধ হেল্পলাইন',
    description: 'Help for violence against women and children, 24/7.',
    descriptionBn: 'নারী ও শিশুর প্রতি সহিংসতায় সাহায্য, ২৪ ঘণ্টা।',
  },
  {
    number: '333',
    name: 'National Call Centre',
    nameBn: 'জাতীয় তথ্য বাতায়ন',
    description: 'Government information and services.',
    descriptionBn: 'সরকারি তথ্য ও সেবা।',
  },
];
