import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import {
  ancSchedule,
  bloodPressureLevel,
  gestationalAge,
  isAnaemic,
  type BpLevel,
  type ContactStatus,
} from '@/domain/maternal/pregnancy';
import type { CareVisit, Pregnancy, Sex } from '@/domain/maternal/types';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { useMaternalRecord } from './useMaternalRecord';

const CONTACT_BADGE: Record<ContactStatus, { cls: string; label: string }> = {
  done: { cls: 'badge-ok', label: 'Done' },
  due: { cls: 'badge-warn', label: 'Due now' },
  missed: { cls: 'badge-bad', label: 'Missed' },
  upcoming: { cls: 'badge-neutral', label: 'Upcoming' },
};

const BP_NOTE: Record<BpLevel, string | undefined> = {
  normal: undefined,
  high: 'High blood pressure — contact your doctor within a day.',
  severe: 'Very high blood pressure — go to a hospital now.',
};

/** Week-by-week tracker: schedule, checkup log and warning flags. */
export function PregnancyPage() {
  const { record, error, run } = useMaternalRecord();
  if (!record) return <p className="muted">Loading…</p>;

  const pregnancy = services.maternal.activePregnancy(record);
  if (!pregnancy) {
    return <EmptyState message="No pregnancy is being tracked. Start one from the Mother & Baby page." />;
  }

  const visits = record.visits
    .filter((v) => v.pregnancyId === pregnancy.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const age = gestationalAge(pregnancy.edd, today());
  const schedule = ancSchedule(
    pregnancy.edd,
    today(),
    visits.filter((v) => v.kind === 'anc').map((v) => v.date),
  );
  const latestBp = visits.find((v) => v.bpSystolic !== undefined);
  const bpLevel = latestBp && bloodPressureLevel(latestBp.bpSystolic, latestBp.bpDiastolic);

  return (
    <>
      <PageHeader
        title={`Week ${age.weeks} + ${age.days} days`}
        subtitle={`Trimester ${age.trimester} · due ${formatDate(pregnancy.edd)} · ${
          age.daysToDue >= 0 ? `${age.daysToDue} days to go` : `${-age.daysToDue} days past due`
        }`}
        actions={<Link to="/mother">← Mother & Baby</Link>}
      />

      {bpLevel && BP_NOTE[bpLevel] && (
        <p className={bpLevel === 'severe' ? 'alert alert-bad' : 'alert alert-warn'}>
          {BP_NOTE[bpLevel]} (last reading {latestBp!.bpSystolic}/{latestBp!.bpDiastolic} on{' '}
          {formatDate(latestBp!.date)})
          {bpLevel === 'severe' && (
            <>
              {' '}
              <Link to="/nearby?emergency=1&specialty=gynae">Find the nearest hospital →</Link>
            </>
          )}
        </p>
      )}
      {age.daysToDue < 0 && (
        <p className="alert alert-warn">You are past your due date. Please talk to your doctor about next steps.</p>
      )}

      <RiskNotes
        pregnancy={pregnancy}
        onSave={(riskNotes) => run((id) => services.maternal.updatePregnancy(id, pregnancy.id, { riskNotes }))}
      />

      <h2>Checkup schedule (8 visits, WHO)</h2>
      <table className="table">
        <thead>
          <tr>
            <th>Visit</th>
            <th>Around</th>
            <th>What happens</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((c) => (
            <tr key={c.number}>
              <td>
                ANC {c.number}
                <div className="muted">week {c.week}</div>
              </td>
              <td>{formatDate(c.date)}</td>
              <td>{c.focus}</td>
              <td>
                <span className={`badge ${CONTACT_BADGE[c.status].cls}`}>{CONTACT_BADGE[c.status].label}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Checkup log</h2>
      <AddVisitForm
        onSubmit={(v) => run((id) => services.maternal.addVisit(id, { ...v, pregnancyId: pregnancy.id }))}
      />
      {visits.length === 0 ? (
        <EmptyState message="No checkups logged yet." />
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Blood pressure</th>
              <th>Weight</th>
              <th>Haemoglobin</th>
              <th>Notes</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visits.map((v) => (
              <VisitRow key={v.id} visit={v} onRemove={() => run((id) => services.maternal.removeVisit(id, v.id))} />
            ))}
          </tbody>
        </table>
      )}

      <h2>Baby is born?</h2>
      <BirthForm onSubmit={(input) => run((id) => services.maternal.endPregnancy(id, pregnancy.id, input))} />

      {error && <p className="error">{error}</p>}
      <p className="muted">
        Warning flags use standard thresholds (BP ≥ 140/90, Hb &lt; 11 g/dL). Always follow your doctor’s advice.
      </p>
    </>
  );
}

function VisitRow({ visit: v, onRemove }: { visit: CareVisit; onRemove: () => void }) {
  const bp = bloodPressureLevel(v.bpSystolic, v.bpDiastolic);
  return (
    <tr>
      <td>
        {formatDate(v.date)}
        <div className="muted">{v.kind.toUpperCase()}</div>
      </td>
      <td>
        {v.bpSystolic !== undefined ? `${v.bpSystolic}/${v.bpDiastolic}` : '—'}{' '}
        {bp === 'high' && <span className="badge badge-warn">High</span>}
        {bp === 'severe' && <span className="badge badge-bad">Very high</span>}
      </td>
      <td>{v.weightKg !== undefined ? `${v.weightKg} kg` : '—'}</td>
      <td>
        {v.hb !== undefined ? `${v.hb} g/dL` : '—'}{' '}
        {isAnaemic(v.hb) && <span className="badge badge-warn">Low (anaemia)</span>}
      </td>
      <td>{v.notes}</td>
      <td>
        <button type="button" className="link" onClick={onRemove}>
          Remove
        </button>
      </td>
    </tr>
  );
}

const num = (s: string) => (s.trim() === '' ? undefined : Number(s));

function AddVisitForm({ onSubmit }: { onSubmit: (v: Omit<CareVisit, 'id' | 'pregnancyId'>) => Promise<boolean> }) {
  const [date, setDate] = useState(today());
  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [weight, setWeight] = useState('');
  const [hb, setHb] = useState('');
  const [notes, setNotes] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit({
      kind: 'anc',
      date,
      bpSystolic: num(sys),
      bpDiastolic: num(dia),
      weightKg: num(weight),
      hb: num(hb),
      notes: notes.trim() || undefined,
    });
    if (ok) {
      setSys('');
      setDia('');
      setWeight('');
      setHb('');
      setNotes('');
    }
  };

  return (
    <form className="filter-bar" onSubmit={submit}>
      <TextField label="Date" type="date" value={date} onChange={setDate} required />
      <TextField label="BP top (systolic)" type="number" value={sys} onChange={setSys} placeholder="120" />
      <TextField label="BP bottom (diastolic)" type="number" value={dia} onChange={setDia} placeholder="80" />
      <TextField label="Weight (kg)" type="number" step="0.1" value={weight} onChange={setWeight} />
      <TextField label="Hb (g/dL)" type="number" step="0.1" value={hb} onChange={setHb} />
      <TextField label="Notes" value={notes} onChange={setNotes} placeholder="e.g. iron tablets given" />
      <button type="submit" disabled={(sys === '') !== (dia === '')} title="Enter both BP numbers, or neither">
        Add checkup
      </button>
    </form>
  );
}

function RiskNotes({ pregnancy, onSave }: { pregnancy: Pregnancy; onSave: (notes: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(pregnancy.riskNotes ?? '');
  return (
    <Card>
      <div className="card-head">
        <h3>Risk notes from your doctor</h3>
        {!editing && (
          <button type="button" className="link" onClick={() => setEditing(true)}>
            Edit
          </button>
        )}
      </div>
      {editing ? (
        <div className="form">
          <TextField label="e.g. previous C-section, diabetes, twins" value={notes} onChange={setNotes} />
          <button
            type="button"
            onClick={() => {
              onSave(notes);
              setEditing(false);
            }}
          >
            Save
          </button>
        </div>
      ) : (
        <p>{pregnancy.riskNotes ?? <span className="muted">None recorded.</span>}</p>
      )}
    </Card>
  );
}

function BirthForm({
  onSubmit,
}: {
  onSubmit: (input: { date: string; baby?: { name: string; sex: Sex; birthWeightKg?: number } }) => Promise<boolean>;
}) {
  const navigate = useNavigate();
  const [date, setDate] = useState(today());
  const [name, setName] = useState('');
  const [sex, setSex] = useState('');
  const [weight, setWeight] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!window.confirm('Mark this pregnancy as ended and add the baby?')) return;
    const ok = await onSubmit({
      date,
      baby: name.trim() && sex ? { name, sex: sex as Sex, birthWeightKg: num(weight) } : undefined,
    });
    if (ok) navigate('/mother');
  };

  return (
    <form className="card form" onSubmit={submit}>
      <p className="muted">Congratulations! Add your baby to start their vaccine and growth tracking.</p>
      <TextField label="Date of birth" type="date" value={date} onChange={setDate} required />
      <TextField label="Baby’s name (can be changed later)" value={name} onChange={setName} />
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
      <TextField label="Birth weight (kg)" type="number" step="0.01" value={weight} onChange={setWeight} />
      <button type="submit">Save birth</button>
    </form>
  );
}
