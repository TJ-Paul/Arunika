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
import { formatAddress, formatMoney, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';

const FILTER_KEYS = ['q', 'division', 'district', 'test', 'verified'] as const;

export function DiagnosticListPage() {
  const { tests, testName } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);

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
      <PageHeader
        title="Diagnostic Centres"
        subtitle="Labs and imaging centres with published test prices and report times"
      />

      <FilterBar onClear={clear}>
        <TextField label="Search" value={f.q} onChange={(v) => set('q', v)} placeholder="Name or area" />
        <SelectField
          label="Test"
          value={f.test}
          options={tests.map((t) => ({ value: t.id, label: t.name }))}
          onChange={(v) => set('test', v)}
        />
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
        <CheckboxField
          label="Verified only"
          checked={f.verified === '1'}
          onChange={(c) => set('verified', c ? '1' : '')}
        />
      </FilterBar>

      <AsyncView state={state}>
        {(centers) =>
          centers.length === 0 ? (
            <EmptyState message="No diagnostic centres match these filters." />
          ) : (
            <div className="list">
              <p className="muted">{centers.length} result(s)</p>
              {centers.map((c) => {
                const selectedTest = f.test ? c.tests.find((t) => t.testId === f.test) : undefined;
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
                        <PriceBasisBadge basis={selectedTest.priceBasis} /> · report in{' '}
                        {formatReportTime(selectedTest.reportHours)}
                        {!selectedTest.available && ' · currently unavailable'}
                      </p>
                    ) : (
                      <p>{c.tests.length} tests offered</p>
                    )}
                    <div className="row">
                      <Link to={`/diagnostics/${c.id}`}>View tests & prices</Link>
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
