import { describe, expect, it } from 'vitest';
import { distanceKm, formatDistance } from './geo';

describe('distanceKm', () => {
  it('is zero for the same point', () => {
    expect(distanceKm({ lat: 23.8, lng: 90.4 }, { lat: 23.8, lng: 90.4 })).toBe(0);
  });

  it('matches the known Dhaka–Chattogram straight-line distance (~215 km)', () => {
    const d = distanceKm({ lat: 23.8103, lng: 90.4125 }, { lat: 22.3569, lng: 91.7832 });
    expect(d).toBeGreaterThan(205);
    expect(d).toBeLessThan(225);
  });
});

describe('formatDistance', () => {
  it('uses metres under 1 km and km above', () => {
    expect(formatDistance(0.45)).toBe('450 m');
    expect(formatDistance(3.26)).toBe('3.3 km');
  });
});
