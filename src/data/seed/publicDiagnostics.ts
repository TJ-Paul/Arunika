/**
 * Real diagnostic centres found via web research, with test prices.
 *
 * Price rules:
 *  - 'published': a price for that test at that provider found in a public
 *    source (listed in `sourceUrls`).
 *  - 'estimated': filler. Based on the typical private price below, which is
 *    anchored on the real published prices found (e.g. CBC BDT 340–500,
 *    MRI brain ~BDT 14,000, chest X-ray BDT 250–600), varied slightly per
 *    centre. Never shown as a real quote.
 */
import type { DiagnosticCenter, ID, TestOffering } from '@/domain/types';
import { DIVISION_OF } from './geography';
import { seededRandom } from './generators/random';

/** Typical private-sector price (BDT) and report time (hours) per test. */
const TYPICAL: Record<ID, { price: number; reportHours: number }> = {
  cbc: { price: 400, reportHours: 6 },
  hba1c: { price: 1000, reportHours: 12 },
  fbs: { price: 150, reportHours: 4 },
  lipid: { price: 1100, reportHours: 12 },
  creatinine: { price: 400, reportHours: 6 },
  tsh: { price: 900, reportHours: 24 },
  'urine-re': { price: 200, reportHours: 6 },
  ecg: { price: 400, reportHours: 1 },
  echo: { price: 2500, reportHours: 2 },
  'xray-chest': { price: 600, reportHours: 3 },
  'usg-abdomen': { price: 2000, reportHours: 3 },
  'usg-pregnancy': { price: 1800, reportHours: 3 },
  'ct-head': { price: 5000, reportHours: 12 },
  'mri-brain': { price: 12000, reportHours: 24 },
};

interface CenterEntry {
  id: string;
  name: string;
  district: string;
  area: string;
  phone?: string;
  website?: string;
  /** Prices actually found in a public source for this provider. */
  published?: Partial<Record<ID, number>>;
  sourceUrls: string[];
}

const CENTERS: CenterEntry[] = [
  {
    id: 'pdc-dhanmondi',
    name: 'Popular Diagnostic Centre — Dhanmondi',
    district: 'Dhaka',
    area: 'Dhanmondi',
    published: { cbc: 400 },
    sourceUrls: [
      'https://www.arogga.com/blog/health-tips/108/cbc-test-price-in-bangladesh',
      'https://sasthyaseba.com/hospitals/popular-diagnostic-centre-ltd-dhanmondi/diagnostics/mri-of-brain',
    ],
  },
  {
    id: 'pdc-mirpur',
    name: 'Popular Diagnostic Centre — Mirpur',
    district: 'Dhaka',
    area: 'Mirpur 1',
    phone: '09666787807',
    published: { cbc: 400 },
    sourceUrls: ['https://sasthyaseba.com/hospitals/popular-diagnostic-centre-ltd-mirpur-unit-1/doctors'],
  },
  {
    id: 'pdc-chattogram',
    name: 'Popular Diagnostic Centre — Chattogram',
    district: 'Chattogram',
    area: 'Panchlaish',
    published: { cbc: 400 },
    sourceUrls: ['https://sasthyaseba.com/hospitals/popular-diagnostic-centre-ltd-chattogram/diagnostics?page=59'],
  },
  {
    id: 'pdc-rangpur',
    name: 'Popular Diagnostic Centre — Rangpur',
    district: 'Rangpur',
    area: 'Dhap, Jail Road',
    phone: '09666 787813',
    published: { cbc: 400 },
    sourceUrls: ['https://sasthyaseba.com/hospitals/popular-diagnostic-centre-ltd-rangpur/diagnostics?page=42'],
  },
  {
    id: 'labaid-diagnostic-dhaka',
    name: 'Labaid Diagnostic',
    district: 'Dhaka',
    area: 'Dhanmondi',
    website: 'https://labaid.com.bd',
    published: { cbc: 400 },
    sourceUrls: [
      'https://labaid.com.bd/en/department/health-check-up-services',
      'https://www.arogga.com/blog/health-tips/108/cbc-test-price-in-bangladesh',
    ],
  },
  {
    id: 'ibn-sina-diagnostic-dhaka',
    name: 'Ibn Sina Diagnostic & Imaging Center',
    district: 'Dhaka',
    area: 'Dhanmondi',
    published: { cbc: 340 },
    sourceUrls: ['https://doctimeeasy.blogspot.com/2024/09/cbc-test-price-in-bangladesh.html'],
  },
  {
    id: 'chevron-chattogram',
    name: 'Chevron Clinical Laboratory',
    district: 'Chattogram',
    area: 'Panchlaish',
    phone: '01755 666969',
    website: 'https://chevronlab.com',
    sourceUrls: ['https://chevronlab.com/range-of-services'],
  },
  {
    id: 'epic-chattogram',
    name: 'Epic Health Care',
    district: 'Chattogram',
    area: 'Medical College Main Gate',
    website: 'https://www.epichcl.com',
    sourceUrls: ['https://www.epichcl.com/all-test'],
  },
];

/** Rounds to the nearest BDT 50 (or 10 for cheap tests) like real price lists. */
const roundPrice = (n: number) => (n < 300 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50);

function offerings(c: CenterEntry): TestOffering[] {
  const r = seededRandom(c.id);
  return Object.entries(TYPICAL).map(([testId, typical]) => {
    const published = c.published?.[testId];
    return {
      testId,
      price: published ?? roundPrice(typical.price * (0.9 + r.next() * 0.25)),
      reportHours: typical.reportHours,
      available: true,
      priceBasis: published !== undefined ? 'published' : 'estimated',
    };
  });
}

export const publicDiagnosticCenters: DiagnosticCenter[] = CENTERS.map((c) => ({
  id: `pub-dc-${c.id}`,
  name: c.name,
  ownership: 'private',
  address: { division: DIVISION_OF[c.district], district: c.district, area: c.area },
  contact: { phone: c.phone, website: c.website },
  verified: false,
  source: 'public',
  sourceUrls: c.sourceUrls,
  tests: offerings(c),
}));
