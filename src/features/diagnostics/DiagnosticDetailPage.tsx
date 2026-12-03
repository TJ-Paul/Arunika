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
import { useLanguage } from '@/i18n/LanguageContext';
import { formatAddress, formatMoney, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';

export function DiagnosticDetailPage() {
  const { id = '' } = useParams();
  const { testName } = useLookups();
  const { t } = useLanguage();
  const state = useAsync(() => services.directory.getDiagnosticCenter(id), [id]);

  return (
    <AsyncView state={state}>
      {(center) =>
        !center ? (
          <EmptyState message={t('directory.diagnostic.notFound')} />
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
            <h2>{t('directory.diagnostic.testsPrices')}</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>{t('directory.diagnostic.test')}</th>
                  <th>{t('directory.diagnostic.price')}</th>
                  <th>{t('directory.diagnostic.reportTime')}</th>
                  <th>{t('directory.status')}</th>
                </tr>
              </thead>
              <tbody>
                {center.tests.map((test) => (
                  <tr key={test.testId}>
                    {/* Test names are medical terms and stay in English. */}
                    <td>{testName(test.testId)}</td>
                    <td>
                      {formatMoney(test.price)} <PriceBasisBadge basis={test.priceBasis} />
                    </td>
                    <td>{formatReportTime(test.reportHours)}</td>
                    <td>
                      <StatusBadge status={test.available ? 'available' : 'unavailable'} />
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
