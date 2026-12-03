/**
 * "What's near me?" — ranks hospitals and diagnostic centres by straight-line
 * distance from a point (the user's location or a chosen district).
 */
import type { DiagnosticCenter, GeoPoint, Hospital } from '@/domain/types';
import { distanceKm } from '@/lib/geo';
import type { DirectoryService } from './directoryService';

export type NearbyKind = 'hospital' | 'diagnostic';

export type NearbyPlace =
  | { kind: 'hospital'; provider: Hospital; distanceKm: number }
  | { kind: 'diagnostic'; provider: DiagnosticCenter; distanceKm: number };

export interface NearbyQuery {
  from: GeoPoint;
  kinds?: NearbyKind[];
  emergencyOnly?: boolean;
  specialtyId?: string;
  /** Ignore places further than this. */
  radiusKm?: number;
  limit?: number;
}

export const isApproximate = (p: NearbyPlace) => p.provider.address.location?.precision === 'district';

export function createNearbyService(directory: DirectoryService) {
  return {
    async find(q: NearbyQuery): Promise<NearbyPlace[]> {
      const kinds = q.kinds ?? ['hospital', 'diagnostic'];
      const places: NearbyPlace[] = [];

      if (kinds.includes('hospital')) {
        const hospitals = await directory.searchHospitals({
          emergencyOnly: q.emergencyOnly,
          specialtyId: q.specialtyId,
        });
        for (const h of hospitals) {
          if (h.address.location)
            places.push({ kind: 'hospital', provider: h, distanceKm: distanceKm(q.from, h.address.location) });
        }
      }
      if (kinds.includes('diagnostic') && !q.emergencyOnly && !q.specialtyId) {
        for (const c of await directory.listDiagnosticCenters()) {
          if (c.address.location)
            places.push({ kind: 'diagnostic', provider: c, distanceKm: distanceKm(q.from, c.address.location) });
        }
      }

      return (
        places
          .filter((p) => q.radiusKm === undefined || p.distanceKm <= q.radiusKm)
          // Places with a known position first; approximate (district-centre) ones after,
          // because their distance is only a rough guess.
          .sort((a, b) => Number(isApproximate(a)) - Number(isApproximate(b)) || a.distanceKm - b.distanceKm)
          .slice(0, q.limit ?? 50)
      );
    },
  };
}

export type NearbyService = ReturnType<typeof createNearbyService>;
