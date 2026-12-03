import { Link, useParams } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { CompareToggle } from '@/components/CompareToggle';
import { AsyncView, Card, EmptyState, PageHeader, SourceBadge } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatAddress, formatClock, formatDateTime, formatMoney, weekdayLabel } from '@/lib/format';
import { services } from '@/services/container';
import { specialtyLabel } from '../hospitals/labels';

export function DoctorDetailPage() {
  const { id = '' } = useParams();
  const { specialties, hospital } = useLookups();
  const { t } = useLanguage();
  // Specialty names follow the UI language.
  const specialtyName = (sid: string) => specialtyLabel(specialties, sid);

  const state = useAsync(async () => {
    const doctor = await services.directory.getDoctor(id);
    const nextSlots = doctor
      ? await Promise.all(doctor.chambers.map((c) => services.appointments.getNextAvailable(doctor.id, c.hospitalId)))
      : [];
    return { doctor, nextSlots };
  }, [id]);

  return (
    <AsyncView state={state}>
      {({ doctor, nextSlots }) =>
        !doctor ? (
          <EmptyState message={t('directory.doctor.notFound')} />
        ) : (
          <>
            <PageHeader
              title={doctor.name}
              subtitle={`${specialtyName(doctor.specialtyId)} · ${doctor.degrees.join(', ')}`}
              actions={
                <>
                  <SourceBadge source={doctor.source} />
                  <CompareToggle kind="doctors" id={doctor.id} />
                </>
              }
            />
            <p>
              {t('directory.doctor.bmdc')} <strong>{doctor.bmdcRegNo}</strong> ·{' '}
              {t('directory.doctor.yearsExp', { n: doctor.experienceYears })}
            </p>

            <h2>{t('directory.doctor.chambers')}</h2>
            <div className="list">
              {doctor.chambers.map((c, i) => {
                const h = hospital(c.hospitalId);
                return (
                  <Card key={c.hospitalId}>
                    <div className="card-head">
                      <Link to={`/hospitals/${c.hospitalId}`}>
                        <h3>{h?.name}</h3>
                      </Link>
                      <strong>{c.fee === 0 ? t('directory.free') : formatMoney(c.fee)}</strong>
                    </div>
                    {h && <p className="muted">{formatAddress(h.address)}</p>}
                    <ul className="plain">
                      {c.schedule.map((s) => (
                        <li key={`${s.day}-${s.start}`}>
                          {weekdayLabel(s.day)} {formatClock(s.start)}–{formatClock(s.end)}
                        </li>
                      ))}
                    </ul>
                    <p>
                      {t('directory.doctor.nextAvailable')}{' '}
                      <strong>
                        {nextSlots[i] ? formatDateTime(nextSlots[i]!.start) : t('directory.doctor.fullyBookedWeek')}
                      </strong>
                    </p>
                    <Link to={`/book/${doctor.id}?hospital=${c.hospitalId}`} className="button">
                      {t('directory.doctor.bookHere')}
                    </Link>
                  </Card>
                );
              })}
            </div>
          </>
        )
      }
    </AsyncView>
  );
}
