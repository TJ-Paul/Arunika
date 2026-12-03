/**
 * Display formatters. All follow the current UI language (see i18n/runtime):
 * in Bangla mode dates, times and money use Bangla digits and month names.
 */
import type { Address, ServiceStatus } from '@/domain/types';
import { localDigits } from '@/i18n/digits';
import { placeName } from '@/i18n/places';
import { getLanguage, locale } from '@/i18n/runtime';

export const formatMoney = (amount: number) =>
  new Intl.NumberFormat(getLanguage() === 'bn' ? 'bn-BD' : 'en-BD', {
    style: 'currency',
    currency: 'BDT',
    maximumFractionDigits: 0,
  }).format(amount);

/** Street and area stay as listed (data); the district is shown in the UI language. */
export const formatAddress = (a: Address) =>
  [a.street, a.area && placeName(a.area), placeName(a.district)].filter(Boolean).join(', ');

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(locale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' });

/** "6 h" / "2 days" — report turnaround time. */
export const formatReportTime = (hours: number) => {
  const bn = getLanguage() === 'bn';
  if (hours < 24) return bn ? `${localDigits(hours, 'bn')} ঘণ্টা` : `${hours} h`;
  const days = Math.round(hours / 24);
  return bn ? `${localDigits(days, 'bn')} দিন` : `${days} day${hours >= 48 ? 's' : ''}`;
};

const STATUS: Record<ServiceStatus, { en: string; bn: string }> = {
  available: { en: 'Available', bn: 'চালু আছে' },
  limited: { en: 'Limited', bn: 'সীমিত' },
  unavailable: { en: 'Unavailable', bn: 'বন্ধ' },
  unknown: { en: 'Not reported', bn: 'তথ্য নেই' },
};

/** Service status label in the current language. */
export const statusLabel = (s: ServiceStatus) => STATUS[s][getLanguage()];

const WEEKDAYS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  bn: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'],
} as const;

/** Short weekday name (0 = Sunday) in the current language. */
export const weekdayLabel = (day: number) => WEEKDAYS[getLanguage()][day];

/** "09:30" → Bangla digits in Bangla mode (schedule times are stored as text). */
export const formatClock = (hhmm: string) => localDigits(hhmm, getLanguage());

/** Any number in the current language's digits. */
export const formatNumber = (n: number | string) => localDigits(n, getLanguage());
