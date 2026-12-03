import type { ProviderBase } from '@/domain/types';
import { formatAddress } from '@/lib/format';
import { googleDirectionsUrl, googleSearchUrl } from '@/lib/geo';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { MARKER_COLORS, ProviderMap } from './map/ProviderMap';
import { Card } from './ui';

/** Small map of one provider, with Google Maps directions. */
export function LocationCard({ provider }: { provider: ProviderBase }) {
  const location = provider.address.location;
  const searchQuery = `${provider.name}, ${provider.address.district}, Bangladesh`;
  // Only asks for the user's location when they press the 📍 button.
  const geo = useGeolocation();
  const { t } = useLanguage();

  return (
    <Card>
      <h3>{t('location.title')}</h3>
      {location ? (
        <>
          <ProviderMap
            height={280}
            user={geo.position}
            onLocate={geo.locate}
            locating={geo.status === 'locating'}
            center={location}
            zoom={location.precision === 'exact' ? 15 : 11}
            markers={[
              {
                id: provider.id,
                position: location,
                color: provider.source === 'sample' ? MARKER_COLORS.sample : MARKER_COLORS.hospital,
                approximate: location.precision === 'district',
                pin: location.precision === 'exact' ? true : undefined,
                popup: provider.name,
              },
            ]}
          />
          {location.precision === 'district' && (
            <p className="muted">{t('location.approx', { district: placeName(provider.address.district) })}</p>
          )}
          <p className="row">
            <a href={googleDirectionsUrl(location, geo.position)} target="_blank" rel="noreferrer">
              {t('location.directions')}
            </a>
            <a href={googleSearchUrl(searchQuery)} target="_blank" rel="noreferrer">
              {t('location.find')}
            </a>
          </p>
        </>
      ) : (
        <p>
          {formatAddress(provider.address)} —{' '}
          <a href={googleSearchUrl(searchQuery)} target="_blank" rel="noreferrer">
            {t('location.findLower')}
          </a>
        </p>
      )}
    </Card>
  );
}
