/**
 * Interactive map of Bangladesh (Leaflet, free, no API key).
 *
 * Base map: Esri "Light Gray Canvas" tiles (no API key needed for development;
 * a production launch needs an ArcGIS account or a self-hosted tile server).
 * Labels are a separate tile layer that only appears once you zoom in to city
 * level, so when zoomed out you see only our district/division names.
 *
 * Kept generic: callers pass plain markers, so other modules (pharmacies,
 * blood banks, ambulances…) can reuse it.
 */
import { useLanguage } from '@/i18n/LanguageContext';
import { useEffect, useState, type ReactNode } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { GeoPoint } from '@/domain/types';
import { BangladeshLayers, LABEL_ZOOM } from './BangladeshLayers';
import { pinIcon } from './icons';

export interface MapMarker {
  id: string;
  position: GeoPoint;
  color: string;
  /** Dashed outline = approximate position. */
  approximate?: boolean;
  /** Show as a big numbered pin (e.g. rank among nearest) instead of a dot. */
  pin?: number | true;
  popup: ReactNode;
}

export interface UserLocation extends GeoPoint {
  /** Accuracy radius in metres, if known. */
  accuracy?: number;
}

const BANGLADESH_CENTRE: GeoPoint = { lat: 23.685, lng: 90.3563 };
/** Keeps panning around Bangladesh. */
const BANGLADESH_BOUNDS: [[number, number], [number, number]] = [
  [19.8, 87.5],
  [27.2, 93.2],
];

const ESRI_CANVAS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
const ATTRIBUTION =
  'Tiles &copy; Esri — Esri, HERE, Garmin, &copy; OpenStreetMap contributors · Boundaries: geoBoundaries, BBS';
/** Esri canvas tiles have no detail beyond this zoom; Leaflet upscales them. */
const MAX_NATIVE_ZOOM = 16;

/** Lets the parent react to clicks on the map (e.g. to drop a pin). */
function ClickHandler({ onClick }: { onClick: (p: GeoPoint) => void }) {
  useMapEvents({ click: (e) => onClick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

export const MARKER_COLORS = {
  hospital: '#c2410c',
  emergency: '#b91c1c',
  diagnostic: '#7c3aed',
  sample: '#9ca3af',
  user: '#2563eb',
  searchPoint: '#059669',
} as const;

/** Whole country, used when there is no focus point. */
const BANGLADESH_FIT: [[number, number], [number, number]] = [
  [20.6, 88.0],
  [26.65, 92.7],
];

/** Re-centres the map when the focus point changes; shows all of Bangladesh when there is none. */
function Recenter({ center, zoom }: { center?: GeoPoint; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    // No animation: Leaflet ignores a new view requested while a zoom animation is running.
    if (center) map.setView([center.lat, center.lng], zoom, { animate: false });
    else map.fitBounds(BANGLADESH_FIT, { animate: false });
  }, [map, center?.lat, center?.lng, zoom]);
  return null;
}

/** City/street names, shown only when zoomed in past district level. */
function CityLabels() {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  if (zoom <= LABEL_ZOOM.districtsUntil) return null;
  return (
    <TileLayer
      url={`${ESRI_CANVAS}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`}
      maxNativeZoom={MAX_NATIVE_ZOOM}
      zIndex={650}
    />
  );
}

/** "📍" button on the map that asks for the user's location. */
function LocateButton({ onLocate, busy }: { onLocate: () => void; busy?: boolean }) {
  const { t } = useLanguage();
  return (
    <div className="leaflet-top leaflet-right">
      <div className="leaflet-control leaflet-bar">
        <button type="button" className="map-locate" title={t('map.locate')} aria-label={t('map.locate')} onClick={onLocate} disabled={busy}>
          {busy ? '…' : '📍'}
        </button>
      </div>
    </div>
  );
}

export function ProviderMap(props: {
  markers: MapMarker[];
  center?: GeoPoint;
  zoom?: number;
  user?: UserLocation;
  onLocate?: () => void;
  locating?: boolean;
  /** A chosen place to search around (someone else's location), shown as a green pin. */
  searchPoint?: GeoPoint & { label?: string };
  /** Called with the clicked position; enables a crosshair cursor. */
  onMapClick?: (point: GeoPoint) => void;
  height?: number;
}) {
  const { t } = useLanguage();
  const focus = props.center ?? props.user;
  const center = focus ?? BANGLADESH_CENTRE;
  const zoom = props.zoom ?? (focus ? 13 : 7);

  return (
    <div className={props.onMapClick ? 'map map-pickable' : 'map'} style={{ height: props.height ?? 480 }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        minZoom={6}
        maxBounds={BANGLADESH_BOUNDS}
        maxBoundsViscosity={0.8}
        scrollWheelZoom
        style={{ height: '100%' }}
      >
        <TileLayer
          attribution={ATTRIBUTION}
          url={`${ESRI_CANVAS}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`}
          maxNativeZoom={MAX_NATIVE_ZOOM}
        />
        <BangladeshLayers />
        <CityLabels />
        <Recenter center={focus} zoom={zoom} />

        {props.markers.map((m) =>
          m.pin ? (
            <Marker
              key={m.id}
              position={[m.position.lat, m.position.lng]}
              icon={pinIcon(m.color, m.pin === true ? undefined : m.pin)}
              zIndexOffset={1000 - (typeof m.pin === 'number' ? m.pin : 0)}
            >
              <Popup>{m.popup}</Popup>
            </Marker>
          ) : (
            <CircleMarker
              key={m.id}
              center={[m.position.lat, m.position.lng]}
              radius={7}
              pathOptions={{
                color: m.color,
                fillColor: m.color,
                fillOpacity: 0.7,
                dashArray: m.approximate ? '3 3' : undefined,
              }}
            >
              <Popup>{m.popup}</Popup>
            </CircleMarker>
          ),
        )}

        {props.user && (
          <>
            {props.user.accuracy !== undefined && (
              <Circle
                center={[props.user.lat, props.user.lng]}
                radius={props.user.accuracy}
                pathOptions={{ color: MARKER_COLORS.user, weight: 1, fillOpacity: 0.1 }}
                interactive={false}
              />
            )}
            <CircleMarker
              center={[props.user.lat, props.user.lng]}
              radius={9}
              pathOptions={{ color: '#fff', weight: 3, fillColor: MARKER_COLORS.user, fillOpacity: 1 }}
            >
              <Popup>{t('map.youAreHere')}</Popup>
            </CircleMarker>
          </>
        )}

        {props.onMapClick && <ClickHandler onClick={props.onMapClick} />}
        {props.searchPoint && (
          <Marker
            position={[props.searchPoint.lat, props.searchPoint.lng]}
            icon={pinIcon(MARKER_COLORS.searchPoint, '★')}
            zIndexOffset={2000}
          >
            <Popup>{props.searchPoint.label ?? t('map.searchingHere')}</Popup>
          </Marker>
        )}

        {props.onLocate && <LocateButton onLocate={props.onLocate} busy={props.locating} />}
      </MapContainer>
    </div>
  );
}
