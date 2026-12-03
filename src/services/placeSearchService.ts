/**
 * Turns a typed place ("Agrabad, Chattogram") into map coordinates.
 *
 * Uses OpenStreetMap's free Nominatim service, limited to Bangladesh.
 * Only the typed text is sent, and only when the user presses Search
 * (Nominatim allows at most 1 request/second, so there is no search-as-you-type).
 * Behind an interface so a paid or self-hosted geocoder can replace it later.
 */
import type { GeoPoint } from '@/domain/types';

export interface PlaceResult extends GeoPoint {
  label: string;
}

export interface PlaceSearchService {
  search(query: string, near?: { district?: string }): Promise<PlaceResult[]>;
}

const ENDPOINT = 'https://nominatim.openstreetmap.org/search';

export function createNominatimPlaceSearch(): PlaceSearchService {
  return {
    async search(query, near = {}) {
      const text = [query.trim(), near.district, 'Bangladesh'].filter(Boolean).join(', ');
      const url = `${ENDPOINT}?format=json&limit=5&countrycodes=bd&addressdetails=0&q=${encodeURIComponent(text)}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Place search is unavailable right now. Try again in a moment.');
      const hits = (await res.json()) as { lat: string; lon: string; display_name: string }[];
      return hits.map((h) => ({
        lat: Number(h.lat),
        lng: Number(h.lon),
        // Drop the trailing ", Bangladesh" — it's always the same.
        label: h.display_name.replace(/, Bangladesh$/, ''),
      }));
    },
  };
}
