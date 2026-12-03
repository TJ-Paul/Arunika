import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { MARKER_COLORS, ProviderMap, type MapMarker } from '@/components/map/ProviderMap';
import { AsyncView, CheckboxField, EmptyState, FilterBar, PageHeader, SelectField, SourceBadge } from '@/components/ui';
import type { GeoPoint } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useQueryFilters } from '@/hooks/useQueryFilters';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { googleDirectionsUrl } from '@/lib/geo';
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
const RADIUS_VALUES = ['5', '10', '25', '50'];
/**
 * Label stored in the URL for a point picked on the map. It stays in English
 * (URLs don't change with the language) and is translated when shown.
 */
const MAP_POINT_LABEL = 'Point chosen on map';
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
  const { t, language } = useLanguage();

  // Option lists are built here so their labels follow the UI language.
  const radiusOptions = RADIUS_VALUES.map((v) => ({ value: v, label: t('nearby.withinKm', { n: Number(v) }) }));
  const showOptions = [
    { value: 'hospital', label: t('nearby.hospitalsOnly') },
    { value: 'diagnostic', label: t('nearby.diagnosticsOnly') },
  ];

  /** "2.3 km" / "450 m", with Bangla digits and units in Bangla mode. */
  const distanceText = (km: number) =>
    km < 1
      ? t('nearby.unitM', { n: localDigits(Math.round(km * 1000), language) })
      : t('nearby.unitKm', { n: localDigits(km.toFixed(1), language) });

  // Only ask for the user's own location in "near me" mode.
  const geo = useGeolocation({ auto: mode === 'me' });

  const centres = useAsync(() => services.directory.listDistrictCentres(), []);

  // The point we search around.
  const chosenPoint: (GeoPoint & { label: string }) | undefined =
    f.lat && f.lng
      ? {
          lat: Number(f.lat),
          lng: Number(f.lng),
          // Address-search labels come from OpenStreetMap and are shown as-is.
          label: !f.label ? t('nearby.chosenPoint') : f.label === MAP_POINT_LABEL ? t('nearby.pointOnMap') : f.label,
        }
      : f.district && centres.data?.[f.district]
        ? { ...centres.data[f.district], label: t('nearby.districtCentre', { district: placeName(f.district) }) }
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
        {isApproximate(p) ? t('nearby.exactUnknown') : t('nearby.away', { distance: distanceText(p.distanceKm) })}
        <br />
        <Link to={detailPath(p)}>{t('nearby.details')}</Link> ·{' '}
        <a href={googleDirectionsUrl(p.provider.address.location!, directionsFrom)} target="_blank" rel="noreferrer">
          {t('nearby.directions')}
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
        title={t('nearby.title')}
        subtitle={t('nearby.subtitle')}
        actions={
          origin && (
            <button type="button" className="secondary" onClick={copyLink}>
              {copied ? t('nearby.linkCopied') : t('nearby.copyLink')}
            </button>
          )
        }
      />

      <div className="tabs">
        <button className={mode === 'me' ? 'active' : ''} onClick={() => setMany({ mode: '' })}>
          {t('nearby.tabMe')}
        </button>
        <button className={mode === 'place' ? 'active' : ''} onClick={() => setMany({ mode: 'place' })}>
          {t('nearby.tabPlace')}
        </button>
      </div>

      {mode === 'me' ? (
        <section className="filter-bar">
          <button type="button" onClick={geo.locate} disabled={geo.status === 'locating'}>
            {geo.status === 'locating'
              ? t('nearby.locating')
              : geo.position
                ? t('nearby.updateLocation')
                : t('nearby.useLocation')}
          </button>
          {geo.status === 'denied' && <span className="error">{t('nearby.locationDenied')}</span>}
          {geo.status === 'unavailable' && <span className="error">{t('nearby.locationUnavailable')}</span>}
        </section>
      ) : (
        <section className="filter-bar column">
          <p className="muted">{t('nearby.placeIntro')}</p>
          <div className="row">
            <SelectField
              label={t('common.district')}
              value={f.district}
              options={Object.values(districtsByDivision)
                .flat()
                .sort()
                .map((d) => ({ value: d, label: placeName(d) }))}
              // A new district clears any exact point from the old one.
              onChange={(district) => setMany({ district, lat: '', lng: '', label: '' })}
              placeholder={t('nearby.selectDistrict')}
            />
          </div>
          <PlaceSearch district={f.district || undefined} onSelect={(r) => setPoint(r, r.label)} />
          {chosenPoint && (
            <p>
              <strong style={{ color: MARKER_COLORS.searchPoint }}>★</strong> {t('nearby.searchingAround')}{' '}
              <strong>{chosenPoint.label}</strong>
              {f.lat && (
                <>
                  {' '}
                  <button type="button" className="link" onClick={() => setMany({ lat: '', lng: '', label: '' })}>
                    {t('nearby.useDistrictCentre')}
                  </button>
                </>
              )}
            </p>
          )}
        </section>
      )}

      <FilterBar onClear={clear}>
        <SelectField
          label={t('nearby.show')}
          value={f.show}
          options={showOptions}
          onChange={(v) => set('show', v)}
          placeholder={t('nearby.everything')}
        />
        <SelectField
          label={t('nearby.department')}
          value={f.specialty}
          options={specialties.map((s) => ({ value: s.id, label: language === 'bn' ? s.nameBn : s.name }))}
          onChange={(v) => set('specialty', v)}
          placeholder={t('common.any')}
        />
        <SelectField
          label={t('nearby.distance')}
          value={f.radius}
          options={radiusOptions}
          onChange={(v) => set('radius', v)}
          placeholder={t('common.any')}
        />
        <CheckboxField
          label={t('nearby.emergencyOnly')}
          checked={f.emergency === '1'}
          onChange={(c) => set('emergency', c ? '1' : '')}
        />
      </FilterBar>

      <p className="legend muted">
        {mode === 'me' ? (
          <>
            <span style={{ color: MARKER_COLORS.user }}>●</span> {t('nearby.legendYou')}
          </>
        ) : (
          <>
            <span style={{ color: MARKER_COLORS.searchPoint }}>★</span> {t('nearby.legendChosen')}
          </>
        )}{' '}
        · {t('nearby.legendNearest', { from: 1, to: PINNED })} ·{' '}
        <span style={{ color: MARKER_COLORS.emergency }}>●</span> {t('nearby.legendEmergency')} ·{' '}
        <span style={{ color: MARKER_COLORS.hospital }}>●</span> {t('nearby.legendHospital')} ·{' '}
        <span style={{ color: MARKER_COLORS.diagnostic }}>●</span> {t('nearby.legendDiagnostic')} ·{' '}
        <span style={{ color: MARKER_COLORS.sample }}>●</span> {t('nearby.legendSample')} · {t('nearby.legendApprox')}
      </p>

      <ProviderMap
        markers={markers}
        user={geo.position}
        onLocate={geo.locate}
        locating={geo.status === 'locating'}
        searchPoint={mode === 'place' ? chosenPoint : undefined}
        onMapClick={mode === 'place' ? (p) => setPoint(p, MAP_POINT_LABEL) : undefined}
        center={origin}
        zoom={origin ? 13 : 7}
      />

      {!origin ? (
        <EmptyState message={mode === 'me' ? t('nearby.emptyMe') : t('nearby.emptyPlace')} />
      ) : (
        <AsyncView state={state}>
          {(places) =>
            places.length === 0 ? (
              <EmptyState message={t('nearby.noneFound')} />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('nearby.colPlace')}</th>
                    <th>{mode === 'me' ? t('nearby.colDistanceYou') : t('nearby.colDistanceStar')}</th>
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
                              ? t('nearby.kindHospitalEmergency')
                              : t('nearby.kindHospital')
                            : t('nearby.kindDiagnostic')}{' '}
                          · {p.provider.address.area}, {placeName(p.provider.address.district)}
                          {isApproximate(p) && t('nearby.rowExactUnknown')}
                        </div>
                      </td>
                      <td>
                        {isApproximate(p)
                          ? t('nearby.somewhereIn', { district: placeName(p.provider.address.district) })
                          : distanceText(p.distanceKm)}
                      </td>
                      <td>
                        <a
                          href={googleDirectionsUrl(p.provider.address.location!, directionsFrom)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t('nearby.directionsLink')}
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
      <p className="muted">{mode === 'place' ? t('nearby.footnotePlace') : t('nearby.footnote')}</p>
    </>
  );
}
