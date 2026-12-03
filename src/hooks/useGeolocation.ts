import { useCallback, useEffect, useState } from 'react';
import type { GeoPoint } from '@/domain/types';

export type GeolocationStatus = 'idle' | 'locating' | 'found' | 'denied' | 'unavailable';

export interface Position extends GeoPoint {
  /** Accuracy radius in metres. */
  accuracy: number;
}

/**
 * The user's position from the browser.
 * Asks only when `locate()` is called, or on mount if `auto` is true.
 * The position stays in memory: it is never stored or sent anywhere.
 */
export function useGeolocation({ auto = false }: { auto?: boolean } = {}) {
  const [position, setPosition] = useState<Position>();
  const [status, setStatus] = useState<GeolocationStatus>('idle');

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) return setStatus('unavailable');
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy });
        setStatus('found');
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    if (auto) locate();
  }, [auto, locate]);

  return { position, status, locate };
}
