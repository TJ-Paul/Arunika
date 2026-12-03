import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/ui';
import { services } from '@/services/container';
import type { PlaceResult } from '@/services/placeSearchService';

/** Address/area search box. Searches only on submit (geocoder rate limit). */
export function PlaceSearch(props: { district?: string; onSelect: (place: PlaceResult) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError(undefined);
    try {
      setResults(await services.places.search(query, { district: props.district }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <form className="row" onSubmit={submit}>
        <TextField
          label={props.district ? `Area or address in ${props.district}` : 'Area or address'}
          value={query}
          onChange={setQuery}
          placeholder="e.g. Agrabad, GEC Circle, Halishahar"
        />
        <button type="submit" disabled={busy || !query.trim()} style={{ alignSelf: 'flex-end' }}>
          {busy ? 'Searching…' : 'Search'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {results && results.length === 0 && (
        <p className="muted">No match found. Try a nearby landmark, or tap the map.</p>
      )}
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
