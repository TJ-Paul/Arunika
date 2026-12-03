/**
 * Bangla for the user-facing messages that services throw (validation and
 * booking errors). Services stay language-neutral and keep their English
 * messages; the UI passes them through `localizeMessage` before showing them.
 * Unknown messages are shown unchanged.
 */
import { getLanguage } from './runtime';

const MESSAGES_BN: Record<string, string> = {
  // appointmentService
  'This time slot is no longer available. Please choose another.': 'এই সময়টি আর খালি নেই। অন্য একটি সময় বেছে নিন।',
  'You already have another appointment at this time.': 'এই সময়ে আপনার আরেকটি অ্যাপয়েন্টমেন্ট আছে।',
  // placeSearchService
  'Place search is unavailable right now. Try again in a moment.':
    'এই মুহূর্তে জায়গা খোঁজা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।',
  // maternalService
  'The last period date can’t be in the future.': 'শেষ মাসিকের তারিখ ভবিষ্যতের হতে পারে না।',
  'That date is more than 43 weeks ago. Please check it.': 'তারিখটি ৪৩ সপ্তাহেরও আগের। একবার দেখে নিন।',
  'A pregnancy is already being tracked.': 'একটি গর্ভাবস্থা আগে থেকেই ট্র্যাক করা হচ্ছে।',
  'The visit date can’t be in the future.': 'চেকআপের তারিখ ভবিষ্যতের হতে পারে না।',
  'Please enter the child’s name.': 'শিশুর নাম লিখুন।',
  'Date of birth can’t be in the future.': 'জন্মতারিখ ভবিষ্যতের হতে পারে না।',
  'Please enter a weight in kg (e.g. 6.5).': 'ওজন কেজিতে লিখুন (যেমন ৬.৫)।',
  'The vaccination date can’t be in the future.': 'টিকা দেওয়ার তারিখ ভবিষ্যতের হতে পারে না।',
  'The vaccination date can’t be before the date of birth.': 'টিকা দেওয়ার তারিখ জন্মতারিখের আগে হতে পারে না।',
  'Something went wrong. Please try again.': 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।',
};

/** Shows a service message in the current UI language (Bangla if we have it). */
export function localizeMessage(message: string): string {
  return getLanguage() === 'bn' ? (MESSAGES_BN[message] ?? message) : message;
}
