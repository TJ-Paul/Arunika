/**
 * "Your baby is now the size of…" — a friendly comparison using fruit and
 * vegetables familiar in Bangladesh. Approximate, for encouragement only.
 */
export interface BabySize {
  fromWeek: number;
  emoji: string;
  en: string;
  bn: string;
}

const SIZES: BabySize[] = [
  { fromWeek: 0, emoji: '🌱', en: 'a tiny seed', bn: 'একটি ছোট্ট বীজ' },
  { fromWeek: 5, emoji: '🫘', en: 'a lentil', bn: 'একটি মসুর ডাল' },
  { fromWeek: 8, emoji: '🫐', en: 'a berry', bn: 'একটি বরই' },
  { fromWeek: 11, emoji: '🍋', en: 'a lime', bn: 'একটি কাগজি লেবু' },
  { fromWeek: 14, emoji: '🍑', en: 'a guava', bn: 'একটি পেয়ারা' },
  { fromWeek: 18, emoji: '🥭', en: 'a mango', bn: 'একটি আম' },
  { fromWeek: 22, emoji: '🍆', en: 'an eggplant', bn: 'একটি বেগুন' },
  { fromWeek: 26, emoji: '🥥', en: 'a coconut', bn: 'একটি নারকেল' },
  { fromWeek: 30, emoji: '🍈', en: 'a papaya', bn: 'একটি পেঁপে' },
  { fromWeek: 34, emoji: '🍍', en: 'a pineapple', bn: 'একটি আনারস' },
  { fromWeek: 37, emoji: '🍉', en: 'a small watermelon', bn: 'একটি ছোট তরমুজ' },
];

export function babySizeAt(week: number): BabySize {
  return [...SIZES].reverse().find((s) => week >= s.fromWeek) ?? SIZES[0];
}
