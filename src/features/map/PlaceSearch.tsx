import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/ui';
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { localizeMessage } from '@/i18n/serviceMessages';
import { services } from '@/services/container';
import type { PlaceResult } from '@/services/placeSearchService';

/** Address/area search box. Searches only on submit (geocoder rate limit). */
export function PlaceSearch(props: { district?: string; onSelect: (place: PlaceResult) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const { t } = useLanguage();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError(undefined);
    try {
      setResults(await services.places.search(query, { district: props.district }));
    } catch (err) {
      // Service errors are English; localizeMessage shows them in the UI language.
      setError(err instanceof Error ? localizeMessage(err.message) : t('nearby.searchFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <form className="row" onSubmit={submit}>
        <TextField
          label={props.district ? t('nearby.areaIn', { district: placeName(props.district) }) : t('nearby.area')}
          value={query}
          onChange={setQuery}
          placeholder={t('nearby.areaPlaceholder')}
        />
        <button type="submit" disabled={busy || !query.trim()} style={{ alignSelf: 'flex-end' }}>
          {busy ? t('nearby.searching') : t('common.search')}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {results && results.length === 0 && <p className="muted">{t('nearby.noMatch')}</p>}
      {results && results.length > 0 && (
        <ul className="place-results">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button
                type="button"
                onClick={() => {
                  props.onSelect(r);
                  setResults(undefined);
                  setQuery('');
                }}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
