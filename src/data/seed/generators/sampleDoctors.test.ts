import { describe, expect, it } from 'vitest';
import { publicFacilities } from '../publicFacilities';
import { generateSampleDoctors } from './sampleDoctors';

describe('generateSampleDoctors', () => {
  const doctors = generateSampleDoctors(publicFacilities);

  it('labels every generated doctor as unverified sample data', () => {
    expect(doctors.length).toBeGreaterThan(0);
    for (const d of doctors) {
      expect(d.source).toBe('sample');
      expect(d.verified).toBe(false);
      expect(d.bmdcRegNo.startsWith('S-')).toBe(true);
    }
  });

  it('is deterministic so saved appointments keep pointing at the same doctors', () => {
    expect(generateSampleDoctors(publicFacilities)).toEqual(doctors);
  });

  it('gives every hospital department at least one doctor', () => {
    for (const h of publicFacilities) {
      for (const dept of h.departments) {
        expect(doctors.some((d) => d.specialtyId === dept.specialtyId && d.chambers[0].hospitalId === h.id)).toBe(true);
      }
    }
  });
});
