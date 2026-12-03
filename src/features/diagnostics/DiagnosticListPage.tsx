import { Link } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { CompareToggle } from '@/components/CompareToggle';
import { LocationFilters } from '@/components/LocationFilters';
import {
  AsyncView,
  Card,
  CheckboxField,
  EmptyState,
  FilterBar,
  PageHeader,
  PriceBasisBadge,
  SelectField,
  SourceBadge,
  TextField,
  VerifiedBadge,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useQueryFilters } from '@/hooks/useQueryFilters';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatAddress, formatMoney, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';

const FILTER_KEYS = ['q', 'division', 'district', 'test', 'verified'] as const;

export function DiagnosticListPage() {
  const { tests, testName } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);
  const { t } = useLanguage();

  const state = useAsync(
    () =>
      services.directory.searchDiagnosticCenters({
        text: f.q,
        division: f.division || undefined,
        district: f.district || undefined,
        testId: f.test || undefined,
        verifiedOnly: f.verified === '1',
      }),
    [f.q, f.division, f.district, f.test, f.verified],
  );

  return (
    <>
      <PageHeader title={t('directory.diagnostics.title')} subtitle={t('directory.diagnostics.subtitle')} />

      <FilterBar onClear={clear}>
        <TextField
          label={t('common.search')}
          value={f.q}
          onChange={(v) => set('q', v)}
          placeholder={t('directory.diagnostics.searchPlaceholder')}
        />
        <SelectField
          label={t('directory.diagnostics.test')}
          value={f.test}
          options={tests.map((test) => ({ value: test.id, label: test.name }))}
          onChange={(v) => set('test', v)}
        />
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
        <CheckboxField
          label={t('directory.verifiedOnly')}
          checked={f.verified === '1'}
          onChange={(c) => set('verified', c ? '1' : '')}
        />
      </FilterBar>

      <AsyncView state={state}>
        {(centers) =>
          centers.length === 0 ? (
            <EmptyState message={t('directory.diagnostics.empty')} />
          ) : (
            <div className="list">
              <p className="muted">{t('common.results', { n: centers.length })}</p>
              {centers.map((c) => {
                const selectedTest = f.test ? c.tests.find((o) => o.testId === f.test) : undefined;
                return (
                  <Card key={c.id}>
                    <div className="card-head">
                      <Link to={`/diagnostics/${c.id}`}>
                        <h3>{c.name}</h3>
                      </Link>
                      <span className="row">
                        <SourceBadge source={c.source} />
                        <VerifiedBadge verified={c.verified} />
                      </span>
                    </div>
                    <p className="muted">{formatAddress(c.address)}</p>
                    {selectedTest ? (
                      <p>
                        {testName(selectedTest.testId)}: <strong>{formatMoney(selectedTest.price)}</strong>{' '}
                        <PriceBasisBadge basis={selectedTest.priceBasis} /> ·{' '}
                        {t('directory.diagnostics.reportIn', { time: formatReportTime(selectedTest.reportHours) })}
                        {!selectedTest.available && ` · ${t('directory.diagnostics.currentlyUnavailable')}`}
                      </p>
                    ) : (
                      <p>{t('directory.diagnostics.testsOffered', { n: c.tests.length })}</p>
                    )}
                    <div className="row">
                      <Link to={`/diagnostics/${c.id}`}>{t('directory.diagnostics.viewTests')}</Link>
                      <CompareToggle kind="diagnostics" id={c.id} />
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        }
      </AsyncView>
    </>
  );
}
