/**
 * Static health content in both languages: daily tips and mental-health
 * reading. Hand-written general advice, not AI and not personal medical
 * advice. Articles link to the publisher's own page.
 */
export interface BilingualText {
  en: string;
  bn: string;
}

export interface Tip {
  id: string;
  topic: 'food' | 'move' | 'sleep' | 'mind' | 'care' | 'water';
  text: BilingualText;
}

export const TIPS: Tip[] = [
  {
    id: 'water-morning',
    topic: 'water',
    text: {
      en: 'Drink a glass of water when you wake up — you go 7–8 hours without any while you sleep.',
      bn: 'ঘুম থেকে উঠে এক গ্লাস পানি খান — ঘুমের ৭–৮ ঘণ্টা শরীর কোনো পানি পায় না।',
    },
  },
  {
    id: 'half-plate',
    topic: 'food',
    text: {
      en: 'Fill half your plate with vegetables and dal, and keep rice to a quarter.',
      bn: 'প্লেটের অর্ধেক সবজি আর ডাল দিয়ে ভরুন, ভাত রাখুন এক-চতুর্থাংশ।',
    },
  },
  {
    id: 'walk-after-meal',
    topic: 'move',
    text: {
      en: 'A 10-minute walk after dinner helps keep blood sugar steady.',
      bn: 'রাতের খাবারের পরে ১০ মিনিট হাঁটলে রক্তে শর্করা স্থির থাকতে সাহায্য করে।',
    },
  },
  {
    id: 'salt',
    topic: 'food',
    text: {
      en: 'Skip the extra raw salt on rice — too much salt raises blood pressure.',
      bn: 'ভাতের সঙ্গে আলাদা কাঁচা লবণ বাদ দিন — বেশি লবণ রক্তচাপ বাড়ায়।',
    },
  },
  {
    id: 'screens-bed',
    topic: 'sleep',
    text: {
      en: 'Put the phone away 30 minutes before bed; screen light makes it harder to fall asleep.',
      bn: 'ঘুমের ৩০ মিনিট আগে ফোন রেখে দিন; স্ক্রিনের আলো ঘুম আসতে দেরি করায়।',
    },
  },
  {
    id: 'sleep-hours',
    topic: 'sleep',
    text: {
      en: 'Adults need 7–9 hours of sleep. Going to bed at the same time every night helps.',
      bn: 'প্রাপ্তবয়স্কদের ৭–৯ ঘণ্টা ঘুম দরকার। প্রতি রাতে একই সময়ে শুতে যাওয়া সাহায্য করে।',
    },
  },
  {
    id: 'stairs',
    topic: 'move',
    text: {
      en: 'Take the stairs for one or two floors instead of the lift — small moves add up.',
      bn: 'এক-দুই তলার জন্য লিফটের বদলে সিঁড়ি ব্যবহার করুন — ছোট ছোট নড়াচড়া মিলে অনেক হয়।',
    },
  },
  {
    id: 'sugary-drinks',
    topic: 'food',
    text: {
      en: 'One soft drink can hold about 8 teaspoons of sugar. Water, lebu pani without sugar or green tea are better.',
      bn: 'একটি কোমল পানীয়ে প্রায় ৮ চা-চামচ চিনি থাকে। পানি, চিনি ছাড়া লেবু পানি বা গ্রিন টি ভালো।',
    },
  },
  {
    id: 'antibiotics',
    topic: 'care',
    text: {
      en: 'Finish the full antibiotic course your doctor gave, even if you feel better — and never take one without a prescription.',
      bn: 'ভালো লাগলেও ডাক্তারের দেওয়া অ্যান্টিবায়োটিকের পুরো কোর্স শেষ করুন — আর প্রেসক্রিপশন ছাড়া কখনো খাবেন না।',
    },
  },
  {
    id: 'handwash',
    topic: 'care',
    text: {
      en: 'Wash hands with soap for 20 seconds before eating and after the toilet — it prevents diarrhoea.',
      bn: 'খাওয়ার আগে ও টয়লেটের পরে ২০ সেকেন্ড সাবান দিয়ে হাত ধুন — ডায়রিয়া প্রতিরোধ করে।',
    },
  },
  {
    id: 'bp-check',
    topic: 'care',
    text: {
      en: 'Over 30? Check your blood pressure at least once a year — high BP often has no symptoms.',
      bn: 'বয়স ৩০-এর বেশি? বছরে অন্তত একবার রক্তচাপ মাপুন — উচ্চ রক্তচাপে প্রায়ই কোনো লক্ষণ থাকে না।',
    },
  },
  {
    id: 'breathing',
    topic: 'mind',
    text: {
      en: 'Feeling tense? Breathe in for 4 counts, hold 4, out for 4, hold 4. Repeat four times.',
      bn: 'অস্থির লাগছে? ৪ গুনে শ্বাস নিন, ৪ গুনে ধরে রাখুন, ৪ গুনে ছাড়ুন, ৪ গুনে থামুন। চারবার করুন।',
    },
  },
  {
    id: 'talk',
    topic: 'mind',
    text: {
      en: 'Talking to someone you trust about a worry makes it lighter. You don’t have to carry it alone.',
      bn: 'চিন্তার কথা বিশ্বস্ত কাউকে বললে বোঝা হালকা হয়। একা বয়ে বেড়াতে হবে না।',
    },
  },
  {
    id: 'sunlight',
    topic: 'move',
    text: {
      en: '15 minutes of morning sunlight helps your body make vitamin D and sets your sleep clock.',
      bn: 'সকালের ১৫ মিনিট রোদ শরীরকে ভিটামিন ডি তৈরিতে সাহায্য করে এবং ঘুমের ঘড়ি ঠিক রাখে।',
    },
  },
  {
    id: 'heat',
    topic: 'water',
    text: {
      en: 'On hot days drink before you feel thirsty, and add a pinch of salt and sugar (or ORS) if you sweat a lot.',
      bn: 'গরমের দিনে তৃষ্ণা পাওয়ার আগেই পানি খান; খুব ঘামলে এক চিমটি লবণ-চিনি বা খাবার স্যালাইন মেশান।',
    },
  },
  {
    id: 'fruit',
    topic: 'food',
    text: {
      en: 'Seasonal local fruit — guava, papaya, amla — gives more vitamin C than most imported fruit.',
      bn: 'মৌসুমি দেশি ফল — পেয়ারা, পেঁপে, আমলকী — বেশিরভাগ বিদেশি ফলের চেয়ে বেশি ভিটামিন সি দেয়।',
    },
  },
];

/** A stable "tip of the day": the same tip all day, a new one tomorrow. */
export function tipOfTheDay(isoDate: string, offset = 0): Tip {
  const dayNumber = Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);
  return TIPS[(((dayNumber + offset) % TIPS.length) + TIPS.length) % TIPS.length];
}

export interface Article {
  title: BilingualText;
  source: string;
  url: string;
  /** Which moods it suits best (1 = very low … 5 = very good); empty = everyone. */
  forMoods: number[];
}

/** Reading from public-health bodies. Titles are ours; links go to the original page. */
export const MENTAL_HEALTH_ARTICLES: Article[] = [
  {
    title: { en: 'Depression: signs and where to get help', bn: 'বিষণ্নতা: লক্ষণ এবং কোথায় সাহায্য পাবেন' },
    source: 'WHO',
    url: 'https://www.who.int/news-room/fact-sheets/detail/depression',
    forMoods: [1, 2],
  },
  {
    title: { en: 'Anxiety disorders: what they are', bn: 'উদ্বেগজনিত সমস্যা: এগুলো কী' },
    source: 'WHO',
    url: 'https://www.who.int/news-room/fact-sheets/detail/anxiety-disorders',
    forMoods: [1, 2, 3],
  },
  {
    title: { en: 'Doing What Matters in Times of Stress — illustrated guide', bn: 'চাপের সময় যা জরুরি — ছবিসহ নির্দেশিকা' },
    source: 'WHO',
    url: 'https://www.who.int/publications/i/item/9789240003927',
    forMoods: [2, 3],
  },
  {
    title: { en: 'Breathing exercise for stress', bn: 'চাপ কমাতে শ্বাসের ব্যায়াম' },
    source: 'NHS',
    url: 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/',
    forMoods: [1, 2, 3],
  },
  {
    title: { en: 'Every Mind Matters: simple steps for your mental health', bn: 'এভরি মাইন্ড ম্যাটারস: মন ভালো রাখার সহজ উপায়' },
    source: 'NHS',
    url: 'https://www.nhs.uk/every-mind-matters/',
    forMoods: [],
  },
  {
    title: { en: 'Mental health: strengthening our response', bn: 'মানসিক স্বাস্থ্য: মূল তথ্য' },
    source: 'WHO',
    url: 'https://www.who.int/news-room/fact-sheets/detail/mental-health-strengthening-our-response',
    forMoods: [4, 5],
  },
];

/** Articles for a mood, best matches first. */
export const articlesForMood = (mood?: number) =>
  mood === undefined
    ? MENTAL_HEALTH_ARTICLES
    : [...MENTAL_HEALTH_ARTICLES].sort(
        (a, b) => Number(b.forMoods.includes(mood)) - Number(a.forMoods.includes(mood)),
      );
