import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { useProfile } from '@/app/ProfileContext';
import { AsyncView, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import type { TimeSlot } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeMessage } from '@/i18n/serviceMessages';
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
  const { t } = useLanguage();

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
        {/* Split around the link so each language keeps its natural word order. */}
        {t('personal.book.needProfileBefore')} <Link to="/profile">{t('personal.book.needProfileLink')}</Link>
        {t('personal.book.needProfileAfter')}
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
      // Service errors are English; localizeMessage shows them in the UI language.
      setError(e instanceof BookingError ? localizeMessage(e.message) : t('personal.book.failed'));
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
          <EmptyState message={t('personal.book.notFound')} />
        ) : (
          <>
            <PageHeader title={t('personal.book.title', { name: d.name })} subtitle={specialtyName(d.specialtyId)} />

            <section className="filter-bar">
              <SelectField
                label={t('personal.book.chamber')}
                value={hospitalId}
                placeholder={t('personal.book.chooseChamber')}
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

            <h2>{t('personal.book.chooseTime')}</h2>
            <AsyncView state={slotsState}>
              {(slots) =>
                slots.length === 0 ? (
                  <EmptyState message={t('personal.book.noSlots')} />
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
                label={t('personal.book.reason')}
                value={reason}
                onChange={setReason}
                placeholder={t('personal.book.reasonHint')}
              />
              <p>
                {t('personal.book.patient')} <strong>{profile.name}</strong> · {profile.phone}
              </p>
              {selected && chamber && (
                <p>
                  {t('personal.book.summary', {
                    day: formatDay(selected.start),
                    time: formatTime(selected.start),
                    hospital: hospital(chamber.hospitalId)?.name ?? '',
                    fee: formatMoney(chamber.fee),
                  })}
                </p>
              )}
              {error && <p className="error">{error}</p>}
              <button type="button" disabled={!selected || submitting} onClick={confirm}>
                {submitting ? t('personal.book.booking') : t('personal.book.confirm')}
              </button>
            </section>
          </>
        )
      }
    </AsyncView>
  );
}
