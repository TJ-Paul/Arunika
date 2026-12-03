import type { GeoPoint } from '@/domain/types';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle (straight-line) distance between two points, in km. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export const formatDistance = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);

/** Google Maps turn-by-turn directions to a point (opens the app or website). */
export const googleDirectionsUrl = (to: GeoPoint, from?: GeoPoint) =>
  `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}` +
  (from ? `&origin=${from.lat},${from.lng}` : '');

/** Google Maps search by name — useful when our pin is only approximate. */
export const googleSearchUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
