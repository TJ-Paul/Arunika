/**
 * Map layers that frame Bangladesh:
 *  - a dark mask over everything outside the country
 *  - thick division borders and thin district borders
 *  - division names when zoomed far out, district names at mid zoom
 *    (city/street names come from the base map only once zoomed in,
 *    so districts and cities never compete for space)
 */
import { divIcon, type LatLngExpression } from 'leaflet';
import { useMemo, useState } from 'react';
import { GeoJSON, Marker, Polygon, useMapEvents } from 'react-leaflet';
import type { Position } from 'geojson';
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { useBoundaries, type Boundaries } from './useBoundaries';

/** Zoom levels at which each kind of label is shown. */
export const LABEL_ZOOM = {
  divisionsUntil: 7,
  districtsUntil: 10,
} as const;

const WORLD: LatLngExpression[] = [
  [90, -180],
  [90, 180],
  [-90, 180],
  [-90, -180],
];

const toLatLngs = (ring: Position[]): LatLngExpression[] => ring.map(([lng, lat]) => [lat, lng]);

/** Outer rings of every polygon in a collection. */
function outerRings(fc: Boundaries): Position[][] {
  return fc.features.flatMap((f) =>
    f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((p) => p[0]),
  );
}

/** Label position: centre of the bounding box of the feature's largest ring. */
function labelPoint(feature: Boundaries['features'][number]): LatLngExpression {
  const rings =
    feature.geometry.type === 'Polygon'
      ? [feature.geometry.coordinates[0]]
      : feature.geometry.coordinates.map((p) => p[0]);
  const largest = rings.reduce((a, b) => (b.length > a.length ? b : a));
  const lngs = largest.map((p) => p[0]);
  const lats = largest.map((p) => p[1]);
  return [(Math.min(...lats) + Math.max(...lats)) / 2, (Math.min(...lngs) + Math.max(...lngs)) / 2];
}

const label = (text: string, kind: 'division' | 'district') =>
  divIcon({ className: `map-label map-label-${kind}`, html: `<span>${text}</span>`, iconSize: [0, 0] });

export function BangladeshLayers() {
  const boundaries = useBoundaries();
  const [zoom, setZoom] = useState<number>();
  const map = useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  // Division/district labels follow the UI language (re-render on toggle).
  const { language } = useLanguage();
  const currentZoom = zoom ?? map.getZoom();

  // World rectangle with Bangladesh cut out as holes.
  const mask = useMemo(
    () => (boundaries ? [WORLD, ...outerRings(boundaries.country).map(toLatLngs)] : undefined),
    [boundaries],
  );

  if (!boundaries || !mask) return null;

  return (
    <>
      <Polygon
        positions={mask}
        pathOptions={{ stroke: false, fillColor: '#0f172a', fillOpacity: 0.55 }}
        interactive={false}
      />
      <GeoJSON
        data={boundaries.districts}
        style={{ color: '#64748b', weight: 1, opacity: 0.8, fill: false }}
        interactive={false}
      />
      <GeoJSON
        data={boundaries.divisions}
        style={{ color: '#334155', weight: 2.5, opacity: 0.9, fill: false }}
        interactive={false}
      />

      {currentZoom <= LABEL_ZOOM.divisionsUntil &&
        boundaries.divisions.features.map((f) => (
          <Marker
            key={`${f.properties.name}-${language}`}
            position={labelPoint(f)}
            icon={label(placeName(f.properties.name), 'division')}
            interactive={false}
          />
        ))}
      {currentZoom > LABEL_ZOOM.divisionsUntil &&
        currentZoom <= LABEL_ZOOM.districtsUntil &&
        boundaries.districts.features.map((f) => (
          <Marker
            key={`${f.properties.name}-${language}`}
            position={labelPoint(f)}
            icon={label(placeName(f.properties.name), 'district')}
            interactive={false}
          />
        ))}
    </>
  );
}
