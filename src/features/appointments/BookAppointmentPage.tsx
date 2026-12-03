import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { useProfile } from '@/app/ProfileContext';
import { AsyncView, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import type { TimeSlot } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { formatDay, formatMoney, formatTime } from '@/lib/format';
import { groupBy } from '@/lib/search';
import { BookingError } from '@/services/appointmentService';
import { services } from '@/services/container';

export function BookAppointmentPage() {
  const { doctorId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { hospital, specialtyName } = useLookups();

  const doctorState = useAsync(() => services.directory.getDoctor(doctorId), [doctorId]);
  const doctor = doctorState.data;
  // Default to the doctor's first chamber when none is chosen.
  const hospitalId = params.get('hospital') ?? doctor?.chambers[0]?.hospitalId ?? '';
  const chamber = doctor?.chambers.find((c) => c.hospitalId === hospitalId);

  const slotsState = useAsync(
    () => services.appointments.getAvailableSlots(doctorId, { hospitalId }),
    [doctorId, hospitalId],
  );

  const [selected, setSelected] = useState<TimeSlot>();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  if (!profile) {
    return (
      <p>
        Please <Link to="/profile">set up your profile</Link> before booking an appointment.
      </p>
    );
  }

  const confirm = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError(undefined);
    try {
      await services.appointments.book({ patientId: profile.id, slot: selected, reason });
      navigate('/appointments', { state: { justBooked: true } });
    } catch (e) {
      setError(e instanceof BookingError ? e.message : 'Booking failed. Please try again.');
      setSelected(undefined);
      slotsState.reload();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AsyncView state={doctorState}>
      {(d) =>
        !d ? (
          <EmptyState message="Doctor not found." />
        ) : (
          <>
            <PageHeader title={`Book: ${d.name}`} subtitle={specialtyName(d.specialtyId)} />

            <section className="filter-bar">
              <SelectField
                label="Chamber"
                value={hospitalId}
                placeholder="Choose chamber"
                options={d.chambers.map((c) => ({
                  value: c.hospitalId,
                  label: `${hospital(c.hospitalId)?.name ?? c.hospitalId} — ${formatMoney(c.fee)}`,
                }))}
                onChange={(v) => {
                  setSelected(undefined);
                  setParams(v ? { hospital: v } : {}, { replace: true });
                }}
              />
            </section>

            <h2>Choose a time (next 7 days)</h2>
            <AsyncView state={slotsState}>
              {(slots) =>
                slots.length === 0 ? (
                  <EmptyState message="No open slots in the next 7 days at this chamber." />
                ) : (
                  <div className="slot-days">
                    {Object.entries(groupBy(slots, (s) => formatDay(s.start))).map(([day, daySlots]) => (
                      <div key={day} className="slot-day">
                        <strong>{day}</strong>
                        <div className="slots">
                          {daySlots.map((s) => (
                            <button
                              key={s.start}
                              type="button"
                              className={selected?.start === s.start ? 'slot active' : 'slot'}
                              onClick={() => setSelected(s)}
                            >
                              {formatTime(s.start)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
            </AsyncView>

            <section className="confirm card">
              <TextField
                label="Reason for visit (optional)"
                value={reason}
                onChange={setReason}
                placeholder="e.g. follow-up, chest pain"
              />
              <p>
                Patient: <strong>{profile.name}</strong> · {profile.phone}
              </p>
              {selected && chamber && (
                <p>
                  {formatDay(selected.start)} at {formatTime(selected.start)} · {hospital(chamber.hospitalId)?.name} ·
                  Fee {formatMoney(chamber.fee)}
                </p>
              )}
              {error && <p className="error">{error}</p>}
              <button type="button" disabled={!selected || submitting} onClick={confirm}>
                {submitting ? 'Booking…' : 'Confirm appointment'}
              </button>
            </section>
          </>
        )
      }
    </AsyncView>
  );
}
