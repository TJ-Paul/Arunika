import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { MARKER_COLORS, ProviderMap, type MapMarker } from '@/components/map/ProviderMap';
import { AsyncView, CheckboxField, EmptyState, FilterBar, PageHeader, SelectField, SourceBadge } from '@/components/ui';
import type { GeoPoint } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useQueryFilters } from '@/hooks/useQueryFilters';
import { formatDistance, googleDirectionsUrl } from '@/lib/geo';
import { services } from '@/services/container';
import { isApproximate, type NearbyKind, type NearbyPlace } from '@/services/nearbyService';
import { PlaceSearch } from './PlaceSearch';

/**
 * URL state (so a search can be bookmarked or shared):
 *  mode     'me' (default) | 'place'
 *  district chosen district when searching around another place
 *  lat,lng  exact point within that district (from address search or a map tap)
 *  label    human-readable name of that point
 */
const FILTER_KEYS = ['mode', 'district', 'lat', 'lng', 'label', 'show', 'emergency', 'specialty', 'radius'] as const;
const RADIUS_OPTIONS = ['5', '10', '25', '50'].map((v) => ({ value: v, label: `Within ${v} km` }));
const SHOW_OPTIONS = [
  { value: 'hospital', label: 'Hospitals only' },
  { value: 'diagnostic', label: 'Diagnostic centres only' },
];
/** How many of the closest (exactly located) places get a numbered pin. */
const PINNED = 5;

const detailPath = (p: NearbyPlace) =>
  p.kind === 'hospital' ? `/hospitals/${p.provider.id}` : `/diagnostics/${p.provider.id}`;

const colorOf = (p: NearbyPlace) =>
  p.provider.source === 'sample'
    ? MARKER_COLORS.sample
    : p.kind === 'diagnostic'
      ? MARKER_COLORS.diagnostic
      : p.provider.hasEmergency
        ? MARKER_COLORS.emergency
        : MARKER_COLORS.hospital;

/**
 * Find hospitals and diagnostic centres near a starting point:
 *  - "Near me": the browser's location
 *  - "Near another place": e.g. a relative's home in another district,
 *    chosen by district, then refined by address search or a tap on the map
 */
export function NearbyPage() {
  const { specialties, districtsByDivision } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);
  const mode = f.mode === 'place' ? 'place' : 'me';
  const [copied, setCopied] = useState(false);

  // Only ask for the user's own location in "near me" mode.
  const geo = useGeolocation({ auto: mode === 'me' });

  const centres = useAsync(() => services.directory.listDistrictCentres(), []);

  // The point we search around.
  const chosenPoint: (GeoPoint & { label: string }) | undefined =
    f.lat && f.lng
      ? { lat: Number(f.lat), lng: Number(f.lng), label: f.label || 'Chosen point' }
      : f.district && centres.data?.[f.district]
        ? { ...centres.data[f.district], label: `${f.district} (district centre)` }
        : undefined;
  const origin: GeoPoint | undefined = mode === 'me' ? geo.position : chosenPoint;

  const state = useAsync(
    async () =>
      origin
        ? services.nearby.find({
            from: origin,
            kinds: f.show ? [f.show as NearbyKind] : undefined,
            emergencyOnly: f.emergency === '1',
            specialtyId: f.specialty || undefined,
            radiusKm: f.radius ? Number(f.radius) : undefined,
            limit: 30,
          })
        : [],
    [origin?.lat, origin?.lng, f.show, f.emergency, f.specialty, f.radius],
  );

  const setPoint = (p: GeoPoint, label: string) => setMany({ lat: p.lat.toFixed(5), lng: p.lng.toFixed(5), label });

  // Directions start from the chosen place (e.g. the relative's home) in "place" mode.
  const directionsFrom = mode === 'me' ? geo.position : chosenPoint;

  let rank = 0;
  const markers: MapMarker[] = (state.data ?? []).map((p) => ({
    pin: !isApproximate(p) && rank < PINNED ? ++rank : undefined,
    id: p.provider.id,
    position: p.provider.address.location!,
    color: colorOf(p),
    approximate: isApproximate(p),
    popup: (
      <>
        <strong>{p.provider.name}</strong>
        <br />
        {isApproximate(p) ? 'Exact location unknown' : `${formatDistance(p.distanceKm)} away`}
        <br />
        <Link to={detailPath(p)}>Details</Link> ·{' '}
        <a href={googleDirectionsUrl(p.provider.address.location!, directionsFrom)} target="_blank" rel="noreferrer">
          Directions
        </a>
      </>
    ),
  }));
  const pinRank = new Map(markers.filter((m) => typeof m.pin === 'number').map((m) => [m.id, m.pin as number]));

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the address bar still has the link */
    }
  };

  return (
    <>
      <PageHeader
        title="Find Nearby"
        subtitle="Hospitals and diagnostic centres near you, or near someone else"
        actions={
          origin && (
            <button type="button" className="secondary" onClick={copyLink}>
              {copied ? '✓ Link copied' : 'Copy link'}
            </button>
          )
        }
      />

      <div className="tabs">
        <button className={mode === 'me' ? 'active' : ''} onClick={() => setMany({ mode: '' })}>
          📍 Near me
        </button>
        <button className={mode === 'place' ? 'active' : ''} onClick={() => setMany({ mode: 'place' })}>
          ★ Near another place
        </button>
      </div>

      {mode === 'me' ? (
        <section className="filter-bar">
          <button type="button" onClick={geo.locate} disabled={geo.status === 'locating'}>
            {geo.status === 'locating' ? 'Locating…' : geo.position ? '↻ Update my location' : '📍 Use my location'}
          </button>
          {geo.status === 'denied' && (
            <span className="error">
              Location permission was denied. Allow it in your browser, or use “Near another place”.
            </span>
          )}
          {geo.status === 'unavailable' && <span className="error">Your location isn’t available right now.</span>}
        </section>
      ) : (
        <section className="filter-bar column">
          <p className="muted">
            Looking for care for someone else, e.g. a relative in another city? Choose their district, then search their
            area or tap the map where they are.
          </p>
          <div className="row">
            <SelectField
              label="District"
              value={f.district}
              options={Object.values(districtsByDivision)
                .flat()
                .sort()
                .map((d) => ({ value: d, label: d }))}
              // A new district clears any exact point from the old one.
              onChange={(district) => setMany({ district, lat: '', lng: '', label: '' })}
              placeholder="Select district"
            />
          </div>
          <PlaceSearch district={f.district || undefined} onSelect={(r) => setPoint(r, r.label)} />
          {chosenPoint && (
            <p>
              <strong style={{ color: MARKER_COLORS.searchPoint }}>★</strong> Searching around:{' '}
              <strong>{chosenPoint.label}</strong>
              {f.lat && (
                <>
                  {' '}
                  <button type="button" className="link" onClick={() => setMany({ lat: '', lng: '', label: '' })}>
                    use district centre instead
                  </button>
                </>
              )}
            </p>
          )}
        </section>
      )}

      <FilterBar onClear={clear}>
        <SelectField
          label="Show"
          value={f.show}
          options={SHOW_OPTIONS}
          onChange={(v) => set('show', v)}
          placeholder="Everything"
        />
        <SelectField
          label="Department"
          value={f.specialty}
          options={specialties.map((s) => ({ value: s.id, label: s.name }))}
          onChange={(v) => set('specialty', v)}
          placeholder="Any"
        />
        <SelectField
          label="Distance"
          value={f.radius}
          options={RADIUS_OPTIONS}
          onChange={(v) => set('radius', v)}
          placeholder="Any"
        />
        <CheckboxField
          label="Emergency only"
          checked={f.emergency === '1'}
          onChange={(c) => set('emergency', c ? '1' : '')}
        />
      </FilterBar>

      <p className="legend muted">
        {mode === 'me' ? (
          <>
            <span style={{ color: MARKER_COLORS.user }}>●</span> You
          </>
        ) : (
          <>
            <span style={{ color: MARKER_COLORS.searchPoint }}>★</span> Chosen place (tap the map to move it)
          </>
        )}{' '}
        · 📍1–5 nearest · <span style={{ color: MARKER_COLORS.emergency }}>●</span> Hospital with emergency ·{' '}
        <span style={{ color: MARKER_COLORS.hospital }}>●</span> Hospital ·{' '}
        <span style={{ color: MARKER_COLORS.diagnostic }}>●</span> Diagnostic centre ·{' '}
        <span style={{ color: MARKER_COLORS.sample }}>●</span> Sample data · dashed = approximate position
      </p>

      <ProviderMap
        markers={markers}
        user={geo.position}
        onLocate={geo.locate}
        locating={geo.status === 'locating'}
        searchPoint={mode === 'place' ? chosenPoint : undefined}
        onMapClick={mode === 'place' ? (p) => setPoint(p, 'Point chosen on map') : undefined}
        center={origin}
        zoom={origin ? 13 : 7}
      />

      {!origin ? (
        <EmptyState
          message={
            mode === 'me'
              ? 'Allow location access to see what’s near you.'
              : 'Choose a district, search an area, or tap the map to pick a place.'
          }
        />
      ) : (
        <AsyncView state={state}>
          {(places) =>
            places.length === 0 ? (
              <EmptyState message="Nothing found nearby with these filters. Try a larger distance." />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Place</th>
                    <th>{mode === 'me' ? 'Distance from you' : 'Distance from ★'}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {places.map((p) => (
                    <tr key={p.provider.id}>
                      <td>
                        {pinRank.has(p.provider.id) && <span className="rank">{pinRank.get(p.provider.id)}</span>}
                        <Link to={detailPath(p)}>{p.provider.name}</Link> <SourceBadge source={p.provider.source} />
                        <div className="muted">
                          {p.kind === 'hospital'
                            ? p.provider.hasEmergency
                              ? 'Hospital · emergency'
                              : 'Hospital'
                            : 'Diagnostic centre'}{' '}
                          · {p.provider.address.area}, {p.provider.address.district}
                          {isApproximate(p) && ' · exact location unknown'}
                        </div>
                      </td>
                      <td>
                        {isApproximate(p)
                          ? `Somewhere in ${p.provider.address.district}`
                          : formatDistance(p.distanceKm)}
                      </td>
                      <td>
                        <a
                          href={googleDirectionsUrl(p.provider.address.location!, directionsFrom)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Directions ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          }
        </AsyncView>
      )}
      <p className="muted">
        Distances are straight-line. Directions open in Google Maps
        {mode === 'place' ? ', starting from the chosen place' : ''}. Address search uses OpenStreetMap.
      </p>
    </>
  );
}
