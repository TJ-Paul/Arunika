/**
 * One-off data script: looks up map coordinates for every district and listed
 * provider using OpenStreetMap's Nominatim geocoder, and writes them to
 * src/data/seed/coordinates.json.
 *
 *   npm run geocode
 *
 * Respects Nominatim's usage policy (max 1 request/second, identifying
 * User-Agent). Already-known ids are skipped, so re-running only fills gaps.
 *
 * Quality guard: a provider result is only accepted if it lies within 40 km
 * of its district's centre; otherwise the provider falls back to the district
 * centre with precision 'district' (shown as "approximate location").
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DISTRICTS_BY_DIVISION } from '../src/data/seed/geography';
import { publicFacilities } from '../src/data/seed/publicFacilities';
import { publicDiagnosticCenters } from '../src/data/seed/publicDiagnostics';
import { hospitals as sampleHospitals } from '../src/data/seed/hospitals';
import { diagnosticCenters as sampleCenters } from '../src/data/seed/diagnostics';
import { distanceKm } from '../src/lib/geo';
import type { CoordinatesFile, GeoPoint } from '../src/domain/types';

const OUT = 'src/data/seed/coordinates.json';
const USER_AGENT = 'Arunika-prototype/0.1 (healthcare directory geocoding script)';
const MAX_DISTANCE_FROM_DISTRICT_KM = 40;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function geocode(query: string): Promise<GeoPoint | undefined> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=bd&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  await sleep(1100); // policy: at most 1 request per second
  if (!res.ok) throw new Error(`Nominatim ${res.status} for "${query}"`);
  const [hit] = (await res.json()) as { lat: string; lon: string }[];
  return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : undefined;
}

async function main() {
  const data: CoordinatesFile = existsSync(OUT)
    ? JSON.parse(readFileSync(OUT, 'utf8'))
    : { districts: {}, providers: {} };
  const save = () => writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');

  // 1. District centres.
  for (const district of Object.values(DISTRICTS_BY_DIVISION).flat()) {
    if (data.districts[district]) continue;
    const point = (await geocode(`${district} District, Bangladesh`)) ?? (await geocode(`${district}, Bangladesh`));
    if (point) data.districts[district] = point;
    console.log(`district ${district}: ${point ? 'ok' : 'NOT FOUND'}`);
    save();
  }

  // 2. Providers.
  const providers = [...publicFacilities, ...publicDiagnosticCenters, ...sampleHospitals, ...sampleCenters];
  for (const p of providers) {
    if (data.providers[p.id]) continue;
    const centre = data.districts[p.address.district];
    if (!centre) continue;

    // Fictional providers have no real location: pin them to the district centre.
    let point: GeoPoint | undefined;
    if (p.source === 'public') {
      point =
        (await geocode(`${p.name}, ${p.address.district}, Bangladesh`)) ?? (await geocode(`${p.name}, Bangladesh`));
      if (point && distanceKm(point, centre) > MAX_DISTANCE_FROM_DISTRICT_KM) point = undefined;
    }

    data.providers[p.id] = point ? { ...point, precision: 'exact' } : { ...centre, precision: 'district' };
    console.log(`${p.name}: ${point ? 'exact' : 'district centre'}`);
    save();
  }
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
