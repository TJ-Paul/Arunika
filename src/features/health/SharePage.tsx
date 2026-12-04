import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, PageHeader } from '@/components/ui';
import { isGrantLive, minutesLeft } from '@/domain/health/access';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { locale } from '@/i18n/runtime';
import { services } from '@/services/container';
import { NeedProfile, Section } from './components';
import { useHealthRecord } from './useHealthRecord';

/** Re-renders every 30 s so "minutes left" stays current. */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * The patient's privacy control: create a short-lived code for a doctor,
 * cancel it, and see every time the record was opened.
 */
export function SharePage() {
  const { t, language } = useLanguage();
  const { profile, record, error, run } = useHealthRecord();
  const [canAddVisit, setCanAddVisit] = useState(false);
  const now = useNow();

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const live = record.grants.filter((g) => isGrantLive(g, now));
  const past = record.grants.filter((g) => !isGrantLive(g, now)).slice(0, 5);

  return (
    <>
      <PageHeader
        title={t('health.share.title')}
        subtitle={t('health.share.subtitle')}
        actions={<Link to="/doctor">{t('health.share.doctorLink')}</Link>}
      />
      {error && <p className="error">{error}</p>}

      <section className="card share-create">
        <label className="checkbox">
          <input type="checkbox" checked={canAddVisit} onChange={(e) => setCanAddVisit(e.target.checked)} />
          {t('health.share.allowAdd')}
        </label>
        <button type="button" onClick={() => run((id) => services.health.createAccessCode(id, canAddVisit))}>
          {t('health.share.create')}
        </button>
      </section>

      {live.map((g) => (
        <article key={g.code} className="card access-code">
          <p className="muted">{t('health.share.code')}</p>
          <p className="code-digits" aria-label={g.code.split('').join(' ')}>
            {localDigits(g.code.slice(0, 3), language)} {localDigits(g.code.slice(3), language)}
          </p>
          <p>
            {profile.phone} · {t('health.share.left', { n: minutesLeft(g, now) })} ·{' '}
            {t(g.canAddVisit ? 'health.share.canAdd' : 'health.share.viewOnly')}
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => run((id) => services.health.revokeAccessCode(id, g.code))}
          >
            {t('health.share.revoke')}
          </button>
        </article>
      ))}

      {past.length > 0 && (
        <ul className="muted past-codes">
          {past.map((g) => (
            <li key={g.code}>
              {localDigits(g.code, language)} · {formatTime(g.createdAt)} ·{' '}
              {t(g.revoked ? 'health.share.revoked' : 'health.share.expired')}
            </li>
          ))}
        </ul>
      )}

      <Section title={t('health.share.log')}>
        {record.accessLog.length === 0 ? (
          <EmptyState message={t('health.share.noLog')} />
        ) : (
          <ul className="list access-log">
            {record.accessLog.map((e, i) => (
              <li key={i} className="card">
                <strong>
                  {t(e.action === 'viewed' ? 'health.share.viewed' : 'health.share.added', { name: e.doctorName })}
                </strong>
                <span className="muted">
                  {formatTime(e.at)} · {t('health.share.code')} {localDigits(e.code, language)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <p className="muted detail">{t('health.share.prototype')}</p>
    </>
  );
}
