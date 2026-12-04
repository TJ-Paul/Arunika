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
  // healthService
  'Please enter what you are allergic to.': 'কীসে অ্যালার্জি তা লিখুন।',
  'Please enter the condition.': 'রোগের নাম লিখুন।',
  'Please enter the doctor’s name.': 'ডাক্তারের নাম লিখুন।',
  'Please enter the reason for the visit.': 'কেন ডাক্তার দেখালেন তা লিখুন।',
  'Please name the check-up.': 'চেকআপের নাম লিখুন।',
  'Repeat every 1 to 60 months.': '১ থেকে ৬০ মাসের মধ্যে দিন।',
  'The last check-up date can’t be in the future.': 'শেষ চেকআপের তারিখ ভবিষ্যতের হতে পারে না।',
  'Please enter the medicine name.': 'ওষুধের নাম লিখুন।',
  'Add at least one time, like 08:00.': 'অন্তত একটি সময় দিন, যেমন 08:00।',
  'The end date can’t be before the start date.': 'শেষের তারিখ শুরুর তারিখের আগে হতে পারে না।',
  'Enter at least one measurement.': 'অন্তত একটি মাপ দিন।',
  'Please enter a weight in kg (e.g. 62.5).': 'ওজন কেজিতে লিখুন (যেমন ৬২.৫)।',
  'Please enter a height in cm (e.g. 160).': 'উচ্চতা সেমিতে লিখুন (যেমন ১৬০)।',
  'Enter both blood pressure numbers, like 120 / 80.': 'রক্তচাপের দুটো সংখ্যাই দিন, যেমন ১২০ / ৮০।',
  'That blood pressure doesn’t look right. Please check it.': 'রক্তচাপটি ঠিক মনে হচ্ছে না। একবার দেখে নিন।',
  'Enter blood sugar in mmol/L (e.g. 6.1).': 'রক্তে শর্করা mmol/L-এ দিন (যেমন ৬.১)।',
  'The date can’t be in the future.': 'তারিখ ভবিষ্যতের হতে পারে না।',
  'Please enter what you ate.': 'কী খেলেন তা লিখুন।',
  'Please enter the activity.': 'কী ব্যায়াম করলেন তা লিখুন।',
  'Enter the minutes (1–600).': 'মিনিট লিখুন (১–৬০০)।',
  'Please enter your name.': 'আপনার নাম লিখুন।',
  'That number and code don’t match an active code. Ask the patient for a new one.':
    'নম্বর আর কোড কোনো চালু কোডের সঙ্গে মিলছে না। রোগীর কাছে নতুন কোড চান।',
  'This code has expired or was cancelled. Ask the patient for a new one.':
    'কোডটির মেয়াদ শেষ বা বাতিল হয়েছে। রোগীর কাছে নতুন কোড চান।',
  'This code only allows viewing.': 'এই কোড দিয়ে শুধু দেখা যায়।',
  // authService (demo sign-in)
  'Enter a valid Bangladeshi mobile number.': 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন।',
  'Use a password of at least 4 characters.': 'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন।',
  'An account with this mobile number already exists. Sign in instead.':
    'এই মোবাইল নম্বরে আগেই অ্যাকাউন্ট আছে। সাইন ইন করুন।',
  'That mobile number and password don’t match.': 'মোবাইল নম্বর আর পাসওয়ার্ড মিলছে না।',
  'Something went wrong. Please try again.': 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।',
  // fitness
  'Choose 3 to 6 training days a week.': 'সপ্তাহে ৩ থেকে ৬ দিন বেছে নিন।',
  'Please enter an exercise.': 'ব্যায়ামের নাম লিখুন।',
  'Set up a fitness plan first.': 'আগে ফিটনেস প্ল্যান তৈরি করুন।',
  // familyService
  'No account uses this mobile number on Arunika yet.': 'এই মোবাইল নম্বরে অরুণিকায় এখনো কোনো অ্যাকাউন্ট নেই।',
  'That is your own number.': 'এটি আপনার নিজের নম্বর।',
  'You are already connected to this person (or a request is waiting).':
    'এই ব্যক্তির সঙ্গে আপনি আগেই যুক্ত (অথবা অনুরোধ অপেক্ষায় আছে)।',
  'You are not connected to this person.': 'এই ব্যক্তির সঙ্গে আপনি যুক্ত নন।',
};

/** Shows a service message in the current UI language (Bangla if we have it). */
export function localizeMessage(message: string): string {
  return getLanguage() === 'bn' ? (MESSAGES_BN[message] ?? message) : message;
}
