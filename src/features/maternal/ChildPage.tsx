import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageHeader, TextField } from '@/components/ui';
import { ageInMonths, weightBand, type WeightBand } from '@/domain/maternal/growth';
import { vaccineSchedule, type DoseStatus } from '@/domain/maternal/vaccines';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { GrowthChart } from './GrowthChart';
import { useMaternalRecord } from './useMaternalRecord';

const DOSE_BADGE: Record<DoseStatus, { cls: string; label: string }> = {
  given: { cls: 'badge-ok', label: 'Given' },
  due: { cls: 'badge-warn', label: 'Due now' },
  overdue: { cls: 'badge-bad', label: 'Overdue' },
  upcoming: { cls: 'badge-neutral', label: 'Upcoming' },
};

const BAND_TEXT: Record<WeightBand, { cls: string; label: string }> = {
  normal: { cls: 'badge-ok', label: 'Healthy weight' },
  underweight: { cls: 'badge-warn', label: 'Underweight — talk to your doctor' },
  'severely-underweight': { cls: 'badge-bad', label: 'Severely underweight — see a doctor soon' },
};

/** One child's vaccines and growth. */
export function ChildPage() {
  const { id = '' } = useParams();
  const { record, error, run } = useMaternalRecord();
  // Date used by the "Mark given" buttons — lets parents record past doses correctly.
  const [givenOn, setGivenOn] = useState(today());
  if (!record) return <p className="muted">Loading…</p>;

  const child = record.children.find((c) => c.id === id);
  if (!child) return <EmptyState message="Child not found." />;

  const now = today();
  const months = ageInMonths(child.dob, now);
  const doses = vaccineSchedule(
    child.dob,
    now,
    record.doses.filter((d) => d.childId === child.id),
  );
  const growth = record.growth.filter((g) => g.childId === child.id).sort((a, b) => b.date.localeCompare(a.date));
  const points = [
    ...(child.birthWeightKg ? [{ months: 0, weightKg: child.birthWeightKg }] : []),
    ...growth.map((g) => ({ months: ageInMonths(child.dob, g.date), weightKg: g.weightKg })),
  ];
  const latest = growth[0];
  const latestBand = latest && weightBand(child.sex, ageInMonths(child.dob, latest.date), latest.weightKg);
  const overdue = doses.filter((d) => d.status === 'overdue').length;

  return (
    <>
      <PageHeader
        title={child.name}
        subtitle={`${child.sex === 'female' ? 'Girl' : 'Boy'} · born ${formatDate(child.dob)} · ${
          months < 1 ? `${Math.floor(months * 4.35)} weeks` : `${Math.floor(months)} months`
        } old`}
        actions={<Link to="/mother">← Mother & Baby</Link>}
      />

      {overdue > 0 && (
        <p className="alert alert-warn">
          {overdue} vaccine dose(s) overdue. Visit your nearest EPI centre or community clinic — vaccines are free.
        </p>
      )}

      <h2>Vaccines (Bangladesh EPI)</h2>
      <div className="filter-bar">
        <TextField label="Date the dose was given" type="date" value={givenOn} onChange={setGivenOn} />
        <span className="muted">Pick the date from the vaccination card, then press “Mark given” on each dose.</span>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>Vaccine</th>
            <th>Protects against</th>
            <th>Due</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {doses.map((d) => (
            <tr key={d.id}>
              <td>
                <strong>{d.vaccine}</strong>
                <div className="muted">{d.ageLabel}</div>
              </td>
              <td>{d.protectsAgainst}</td>
              <td>{formatDate(d.dueDate)}</td>
              <td>
                <span className={`badge ${DOSE_BADGE[d.status].cls}`}>{DOSE_BADGE[d.status].label}</span>
                {d.givenOn && <div className="muted">on {formatDate(d.givenOn)}</div>}
              </td>
              <td>
                {d.status === 'given' ? (
                  <button
                    type="button"
                    className="link"
                    onClick={() => run((pid) => services.maternal.unmarkDose(pid, child.id, d.id))}
                  >
                    Undo
                  </button>
                ) : (
                  d.status !== 'upcoming' && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => run((pid) => services.maternal.markDose(pid, child.id, d.id, givenOn))}
                    >
                      Mark given{givenOn === now ? ' today' : ` on ${formatDate(givenOn)}`}
                    </button>
                  )
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Growth</h2>
      {latestBand && (
        <p>
          Latest: <strong>{latest.weightKg} kg</strong> on {formatDate(latest.date)}{' '}
          <span className={`badge ${BAND_TEXT[latestBand].cls}`}>{BAND_TEXT[latestBand].label}</span>
        </p>
      )}
      <GrowthChart sex={child.sex} points={points} />
      <p className="legend muted">
        <span style={{ color: '#15803d' }}>━</span> WHO median · <span style={{ color: '#b45309' }}>╍</span> underweight
        line (−2 SD) · <span style={{ color: '#b91c1c' }}>┅</span> severely underweight (−3 SD) · your child’s weights:{' '}
        <span style={{ color: '#15803d' }}>●</span> healthy <span style={{ color: '#b45309' }}>●</span> underweight{' '}
        <span style={{ color: '#b91c1c' }}>●</span> severely underweight
      </p>

      <AddGrowthForm
        onSubmit={(date, weightKg, heightCm) =>
          run((pid) => services.maternal.addGrowth(pid, { childId: child.id, date, weightKg, heightCm }))
        }
      />

      {growth.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Age</th>
              <th>Weight</th>
              <th>Height</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {growth.map((g) => (
              <tr key={g.id}>
                <td>{formatDate(g.date)}</td>
                <td>{ageInMonths(child.dob, g.date).toFixed(1)} months</td>
                <td>{g.weightKg} kg</td>
                <td>{g.heightCm ? `${g.heightCm} cm` : '—'}</td>
                <td>
                  <button
                    type="button"
                    className="link"
                    onClick={() => run((pid) => services.maternal.removeGrowth(pid, g.id))}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {error && <p className="error">{error}</p>}
      <p className="muted">
        Vaccine schedule: Bangladesh EPI. Growth lines: WHO Child Growth Standards (approximate). Not a substitute for
        your doctor’s check-ups. <Link to="/mother/danger-signs">Newborn danger signs →</Link>
      </p>
    </>
  );
}

function AddGrowthForm({
  onSubmit,
}: {
  onSubmit: (date: string, weightKg: number, heightCm?: number) => Promise<boolean>;
}) {
  const [date, setDate] = useState(today());
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await onSubmit(date, Number(weight), height ? Number(height) : undefined)) {
      setWeight('');
      setHeight('');
    }
  };
  return (
    <form className="filter-bar" onSubmit={submit}>
      <TextField label="Date" type="date" value={date} onChange={setDate} required />
      <TextField label="Weight (kg)" type="number" value={weight} onChange={setWeight} required />
      <TextField label="Height (cm, optional)" type="number" value={height} onChange={setHeight} />
      <button type="submit">Add measurement</button>
    </form>
  );
}
