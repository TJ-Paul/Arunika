/**
 * Prepares the map boundary files in public/geo/ (run once after downloading).
 *
 *   node scripts/prepare-boundaries.mjs
 *
 * Sources (geoBoundaries, https://www.geoboundaries.org/):
 *   country.geojson   — ADM0, CC0
 *   divisions.geojson — ADM1, CC0
 *   districts.geojson — ADM2, CC BY 3.0 IGO (Bangladesh Bureau of Statistics, OCHA ROAP)
 *
 * What it does:
 *  - renames old spellings to the ones used in the app (Chittagong → Chattogram …)
 *  - keeps only the `name` property
 *  - rounds coordinates to 3 decimals (~100 m) and drops repeated points,
 *    which makes the files much smaller with no visible difference at district zoom
 */
import { readFileSync, writeFileSync } from 'node:fs';

const DIR = 'public/geo';

const RENAME = {
  Barisal: 'Barishal',
  Bogra: 'Bogura',
  Brahamanbaria: 'Brahmanbaria',
  Chittagong: 'Chattogram',
  Comilla: 'Cumilla',
  Jessore: 'Jashore',
  Maulvibazar: 'Moulvibazar',
  Nawabganj: 'Chapainawabganj',
  Netrakona: 'Netrokona',
  // Typos in the source data
  Bangledesh: 'Bangladesh',
  Rajshani: 'Rajshahi',
};

const round = (n) => Math.round(n * 1000) / 1000;

function simplifyRing(ring) {
  const out = [];
  for (const [x, y] of ring) {
    const p = [round(x), round(y)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  return out.length >= 4 ? out : ring.map(([x, y]) => [round(x), round(y)]);
}

function simplifyGeometry(g) {
  if (g.type === 'Polygon') return { type: g.type, coordinates: g.coordinates.map(simplifyRing) };
  return { type: g.type, coordinates: g.coordinates.map((poly) => poly.map(simplifyRing)) };
}

for (const file of ['country', 'divisions', 'districts']) {
  const path = `${DIR}/${file}.geojson`;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const cleaned = {
    type: 'FeatureCollection',
    features: data.features.map((f) => {
      const raw = (f.properties.shapeName ?? f.properties.name ?? '').replace(/ Division$/, '');
      return {
        type: 'Feature',
        properties: { name: RENAME[raw] ?? raw },
        geometry: simplifyGeometry(f.geometry),
      };
    }),
  };
  writeFileSync(path, JSON.stringify(cleaned));
  console.log(`${file}: ${cleaned.features.map((f) => f.properties.name).join(', ')}`);
}
