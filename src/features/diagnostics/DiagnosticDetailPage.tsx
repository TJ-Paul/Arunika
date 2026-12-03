import { useParams } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { CompareToggle } from '@/components/CompareToggle';
import { LocationCard } from '@/components/LocationCard';
import {
  AsyncView,
  EmptyState,
  PageHeader,
  PriceBasisBadge,
  SourceBadge,
  StatusBadge,
  VerifiedBadge,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { formatAddress, formatMoney, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';

export function DiagnosticDetailPage() {
  const { id = '' } = useParams();
  const { testName } = useLookups();
  const state = useAsync(() => services.directory.getDiagnosticCenter(id), [id]);

  return (
    <AsyncView state={state}>
      {(center) =>
        !center ? (
          <EmptyState message="Diagnostic centre not found." />
        ) : (
          <>
            <PageHeader
              title={center.name}
              subtitle={[formatAddress(center.address), center.contact.phone].filter(Boolean).join(' · ')}
              actions={
                <>
                  <SourceBadge source={center.source} />
                  <VerifiedBadge verified={center.verified} />
                  <CompareToggle kind="diagnostics" id={center.id} />
                </>
              }
            />
            <LocationCard provider={center} />
            <h2>Tests & prices</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Price</th>
                  <th>Report time (est.)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {center.tests.map((t) => (
                  <tr key={t.testId}>
                    <td>{testName(t.testId)}</td>
                    <td>
                      {formatMoney(t.price)} <PriceBasisBadge basis={t.priceBasis} />
                    </td>
                    <td>{formatReportTime(t.reportHours)}</td>
                    <td>
                      <StatusBadge status={t.available ? 'available' : 'unavailable'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )
      }
    </AsyncView>
  );
}
