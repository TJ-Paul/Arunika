import { useEffect, useState } from 'react';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';

export type Boundaries = FeatureCollection<Polygon | MultiPolygon, { name: string }>;

export interface BangladeshBoundaries {
  country: Boundaries;
  divisions: Boundaries;
  districts: Boundaries;
}

/** Loaded once per page session and shared by every map. */
let cache: Promise<BangladeshBoundaries> | undefined;

function load(): Promise<BangladeshBoundaries> {
  const get = (name: string) =>
    fetch(`/geo/${name}.geojson`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load ${name} boundaries`);
      return r.json() as Promise<Boundaries>;
    });
  cache ??= Promise.all([get('country'), get('divisions'), get('districts')]).then(
    ([country, divisions, districts]) => ({ country, divisions, districts }),
  );
  return cache;
}

/** Country, division and district outlines (files in public/geo/). */
export function useBoundaries(): BangladeshBoundaries | undefined {
  const [data, setData] = useState<BangladeshBoundaries>();
  useEffect(() => {
    let active = true;
    load()
      .then((d) => active && setData(d))
      .catch(() => {
        cache = undefined; // allow a retry on the next map
      });
    return () => {
      active = false;
    };
  }, []);
  return data;
}
