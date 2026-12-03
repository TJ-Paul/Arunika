import type { Address, ServiceStatus } from '@/domain/types';

const bdt = new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 });

export const formatMoney = (amount: number) => bdt.format(amount);

export const formatAddress = (a: Address) => [a.street, a.area, a.district].filter(Boolean).join(', ');

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export const formatReportTime = (hours: number) =>
  hours < 24 ? `${hours} h` : `${Math.round(hours / 24)} day${hours >= 48 ? 's' : ''}`;

export const STATUS_LABEL: Record<ServiceStatus, string> = {
  available: 'Available',
  limited: 'Limited',
  unavailable: 'Unavailable',
  unknown: 'Not reported',
};

export const WEEKDAY_LABEL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
