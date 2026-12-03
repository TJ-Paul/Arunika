import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Card, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import { ageInMonths } from '@/domain/maternal/growth';
import { ancSchedule, gestationalAge } from '@/domain/maternal/pregnancy';
import type { Sex } from '@/domain/maternal/types';
import { vaccineSchedule } from '@/domain/maternal/vaccines';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { useMaternalRecord } from './useMaternalRecord';

/** Hub for the Mother & Newborn module: current pregnancy + children. */
export function MaternalHomePage() {
  const { profile, record, error, run } = useMaternalRecord();

  if (!profile) {
    return (
      <p>
        <Link to="/profile">Set up your profile</Link> to start tracking your pregnancy and your baby’s health.
      </p>
    );
  }
  if (!record) return <p className="muted">Loading…</p>;

  const pregnancy = services.maternal.activePregnancy(record);

  return (
    <>
      <PageHeader title="Mother & Baby" subtitle="Pregnancy, checkups, vaccines and growth — all in one place" />

      <Link to="/mother/danger-signs" className="danger-banner">
        ⚠ Check danger signs — বিপদ চিহ্ন দেখুন
      </Link>

      <h2>Pregnancy</h2>
      {pregnancy ? (
        <PregnancySummary
          edd={pregnancy.edd}
          visitDates={record.visits.filter((v) => v.pregnancyId === pregnancy.id).map((v) => v.date)}
        />
      ) : (
        <StartPregnancyForm onSubmit={(lmp, edd) => run((id) => services.maternal.startPregnancy(id, { lmp, edd }))} />
      )}

      <h2>Children</h2>
      {record.children.length === 0 ? (
        <EmptyState message="No children added yet." />
      ) : (
        <div className="grid-2">
          {record.children.map((c) => {
            const months = ageInMonths(c.dob, today());
            const due = vaccineSchedule(
              c.dob,
              today(),
              record.doses.filter((d) => d.childId === c.id),
            ).filter((d) => d.status === 'due' || d.status === 'overdue');
            return (
              <Link key={c.id} to={`/mother/child/${c.id}`} className="card-link">
                <Card>
                  <h3>{c.name}</h3>
                  <p className="muted">
                    {months < 1 ? `${Math.floor(months * 4.35)} weeks old` : `${Math.floor(months)} months old`} · born{' '}
                    {formatDate(c.dob)}
                  </p>
                  <p>
                    {due.length > 0 ? (
                      <span className="badge badge-warn">{due.length} vaccine(s) due</span>
                    ) : (
                      <span className="badge badge-ok">Vaccines up to date</span>
                    )}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <AddChildForm onSubmit={(child) => run((id) => services.maternal.addChild(id, child))} />

      {error && <p className="error">{error}</p>}
      <p className="muted">
        General guidance based on WHO and Bangladesh EPI schedules. It does not replace your doctor’s advice.
      </p>
    </>
  );
}

function PregnancySummary({ edd, visitDates }: { edd: string; visitDates: string[] }) {
  const age = gestationalAge(edd, today());
  const next = ancSchedule(edd, today(), visitDates).find((c) => c.status === 'due' || c.status === 'upcoming');
  return (
    <Link to="/mother/pregnancy" className="card-link">
      <Card>
        <div className="card-head">
          <h3>
            Week {age.weeks} + {age.days} days
          </h3>
          <span className="badge badge-neutral">Trimester {age.trimester}</span>
        </div>
        <p>
          Due date: <strong>{formatDate(edd)}</strong>{' '}
          {age.daysToDue >= 0
            ? `(${age.daysToDue} days to go)`
            : `(${-age.daysToDue} days past due — contact your doctor)`}
        </p>
        {next && (
          <p>
            Next checkup: <strong>ANC {next.number}</strong> around {formatDate(next.date)}
            {next.status === 'due' && <span className="badge badge-warn"> due now</span>}
          </p>
        )}
        <p className="muted">Open the tracker →</p>
      </Card>
    </Link>
  );
}

function StartPregnancyForm({ onSubmit }: { onSubmit: (lmp: string, edd?: string) => void }) {
  const [lmp, setLmp] = useState('');
  const [edd, setEdd] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (lmp) onSubmit(lmp, edd || undefined);
  };
  return (
    <form className="card form" onSubmit={submit}>
      <p>Expecting? Start tracking your pregnancy week by week.</p>
      <TextField label="First day of your last period" type="date" value={lmp} onChange={setLmp} required />
      <TextField label="Due date from your doctor (optional)" type="date" value={edd} onChange={setEdd} />
      <button type="submit">Start tracking</button>
    </form>
  );
}

function AddChildForm({
  onSubmit,
}: {
  onSubmit: (child: { name: string; dob: string; sex: Sex; birthWeightKg?: number }) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState('');
  const [weight, setWeight] = useState('');

  if (!open) {
    return (
      <button type="button" className="secondary" onClick={() => setOpen(true)}>
        + Add a child
      </button>
    );
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit({ name, dob, sex: sex as Sex, birthWeightKg: weight ? Number(weight) : undefined });
    if (ok) setOpen(false);
  };
  return (
    <form className="card form" onSubmit={submit}>
      <TextField label="Child’s name" value={name} onChange={setName} required />
      <TextField label="Date of birth" type="date" value={dob} onChange={setDob} required />
      <SelectField
        label="Sex"
        value={sex}
        placeholder="Choose"
        options={[
          { value: 'female', label: 'Girl' },
          { value: 'male', label: 'Boy' },
        ]}
        onChange={setSex}
      />
      <TextField label="Birth weight in kg (optional)" type="number" value={weight} onChange={setWeight} />
      <div className="row">
        <button type="submit" disabled={!sex}>
          Save
        </button>
        <button type="button" className="secondary" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
