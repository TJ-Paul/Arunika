import { Link, useParams } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { bpLevel, latestMeasurements } from '@/domain/health/body';
import { sortByDue } from '@/domain/health/checkups';
import { clockTime, dosesFor } from '@/domain/health/meds';
import { ageInMonths } from '@/domain/maternal/growth';
import { gestationalAge } from '@/domain/maternal/pregnancy';
import { vaccineSchedule } from '@/domain/maternal/vaccines';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { useDueLabel } from '../health/CheckupsPage';
import { MOOD_FACES } from '../health/MindPage';
import { NeedProfile } from '../health/components';
import { useRelationLabel } from './FamilyPage';

/** Read-only health summary of a connected family member. */
export function FamilyMemberPage() {
  const { t } = useLanguage();
  const { id = '' } = useParams();
  const { profile } = useProfile();
  const label = useRelationLabel();
  const dueLabel = useDueLabel();
  const data = useAsync(async () => {
    if (!profile) return undefined;
    const member = (await services.family.list(profile.id)).find(
      (m) => m.otherId === id && m.link.status === 'accepted',
    );
    if (!member) return null;
    return { member, ...(await services.family.records(profile.id, id)) };
  }, [profile?.id, id]);

  if (!profile) return <NeedProfile />;
  if (data.data === undefined) return <p className="muted">{t('common.loading')}</p>;
  if (data.data === null) return <EmptyState message={t('family.notConnected')} />;

  const { member, health, maternal } = data.data;
  const day = today();
  const doses = dosesFor(day, health.medications, health.dosesTaken);
  const now = clockTime(new Date());
  const late = doses.filter((d) => !d.taken && d.time <= now);
  const markTaken = async (medId: string, time: string) => {
    await services.family.toggleDose(profile.id, id, medId, day, time);
    data.reload();
  };
  const phone = member.profile.phone;
  const taken = doses.filter((d) => d.taken).length;
  const body = latestMeasurements(health.measurements);
  const bp = bpLevel(body.bpSystolic, body.bpDiastolic);
  const next = sortByDue(health.checkups)[0];
  const nextDue = next && dueLabel(next);
  const pregnancy = services.maternal.activePregnancy(maternal);
  const mood = [...health.moods].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <>
      <PageHeader
        title={t('family.memberTitle', {
          name: member.profile.name,
          relation: label(member.relation, member.profile.gender),
        })}
        actions={<Link to="/family">← {t('family.backToFamily')}</Link>}
      />

      {late.length > 0 && (
        <section className="card missed-alert" role="alert">
          <p>
            <strong>⏰ {t('family.missedTitle', { name: member.profile.name, n: late.length })}</strong>
          </p>
          <ul className="plain-list">
            {late.map((d) => (
              <li key={`${d.medication.id}-${d.time}`}>
                {d.time} · {d.medication.name}
                {d.medication.dose && ` · ${d.medication.dose}`}
              </li>
            ))}
          </ul>
          <div className="row">
            <a className="button call-btn" href={`tel:${phone}`}>
              📞 {t('family.call')}
            </a>
            <a
              className="button secondary"
              href={`sms:${phone}?body=${encodeURIComponent(t('family.smsBody', { list: late.map((d) => `${d.time} ${d.medication.name}`).join(', ') }))}`}
            >
              💬 {t('family.remind')}
            </a>
          </div>
        </section>
      )}

      {health.allergies.length > 0 && (
        <p className="alert alert-bad">
          ⚠ {t('health.dash.allergyAlert', { list: health.allergies.map((a) => a.substance).join(', ') })}
        </p>
      )}

      <div className="dash-grid">
        {pregnancy && (
          <section className="card">
            <h2>{t('family.pregnancy')}</h2>
            <p>
              <strong>
                {t('family.pregWeek', {
                  w: gestationalAge(pregnancy.edd, day).weeks,
                  date: formatDate(pregnancy.edd),
                })}
              </strong>
            </p>
            <progress max={40} value={gestationalAge(pregnancy.edd, day).weeks} />
          </section>
        )}

        <section className="card">
          <h2>{t('family.medsToday')}</h2>
          {doses.length === 0 ? (
            <p className="muted">{t('health.dash.medsNone')}</p>
          ) : (
            <>
              <p className="muted">{t('health.dash.medsDone', { done: taken, total: doses.length })}</p>
              <progress max={doses.length} value={taken} />
              <ul className="plain-list">
                {doses.map((d) => (
                  <li
                    key={`${d.medication.id}-${d.time}`}
                    className={`family-dose ${d.taken ? 'done' : ''} ${!d.taken && d.time <= now ? 'late' : ''}`}
                  >
                    <span>
                      {d.taken ? '✓' : '○'} {d.time} · {d.medication.name}
                      {!d.taken && d.time <= now && <span className="badge badge-bad">{t('family.late')}</span>}
                    </span>
                    <button
                      type="button"
                      className={d.taken ? 'link quiet' : 'secondary small-btn'}
                      onClick={() => markTaken(d.medication.id, d.time)}
                    >
                      {d.taken ? t('family.undoTaken') : t('family.markTaken')}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card">
          <h2>{t('family.latest')}</h2>
          {body.weightKg || bp ? (
            <p className="row">
              {body.weightKg && <span>{t('family.weight', { kg: body.weightKg })}</span>}
              {bp && (
                <span className={`badge ${bp === 'normal' ? 'badge-ok' : 'badge-bad'}`}>
                  {t('family.bp', { s: body.bpSystolic ?? 0, d: body.bpDiastolic ?? 0 })}
                </span>
              )}
            </p>
          ) : (
            <p className="muted">{t('family.noLatest')}</p>
          )}
          {mood && (
            <p className="muted">
              {t('family.lastMood')}: {MOOD_FACES[mood.mood]}
            </p>
          )}
        </section>

        <section className="card">
          <h2>{t('health.dash.nextCheckup')}</h2>
          {next && nextDue ? (
            <p>
              {next.title} · {formatDate(nextDue.due)}{' '}
              <span className={`badge ${nextDue.status === 'overdue' ? 'badge-bad' : 'badge-neutral'}`}>
                {nextDue.label}
              </span>
            </p>
          ) : (
            <p className="muted">{t('health.dash.noCheckups')}</p>
          )}
        </section>

        {maternal.children.length > 0 && (
          <section className="card">
            <h2>{t('family.children')}</h2>
            <ul className="plain-list">
              {maternal.children.map((c) => {
                const due = vaccineSchedule(
                  c.dob,
                  day,
                  maternal.doses.filter((d) => d.childId === c.id),
                ).filter((d) => d.status === 'due' || d.status === 'overdue').length;
                return (
                  <li key={c.id}>
                    <strong>{c.name}</strong> · {t('maternal.monthsOld', { n: Math.floor(ageInMonths(c.dob, day)) })}{' '}
                    {due > 0 ? (
                      <span className="badge badge-warn">{t('maternal.vaccinesDue', { n: due })}</span>
                    ) : (
                      <span className="badge badge-ok">{t('maternal.vaccinesUpToDate')}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
      <p className="muted detail">{t('family.privacy')}</p>
    </>
  );
}
