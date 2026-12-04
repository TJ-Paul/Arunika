import { Link } from 'react-router-dom';

import { articlesForMood } from '@/domain/health/content';
import type { HealthRecord, Mood } from '@/domain/health/types';
import type { MessageKey } from '@/i18n/en';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { addDays, parseDate, today } from '@/lib/dates';
import { locale } from '@/i18n/runtime';
import { services } from '@/services/container';
import { NeedProfile, Section } from './components';
import { useHealthRecord } from './useHealthRecord';

const MOODS: { value: Mood; face: string }[] = [
  { value: 1, face: '😞' },
  { value: 2, face: '🙁' },
  { value: 3, face: '😐' },
  { value: 4, face: '🙂' },
  { value: 5, face: '😄' },
];

/** Five-face mood check-in. Shared with the dashboard. */
export function MoodPicker({ record, onPick }: { record: HealthRecord; onPick: (m: Mood) => void }) {
  const { t } = useLanguage();
  const current = record.moods.find((m) => m.date === today())?.mood;
  return (
    <div className="mood-picker" role="radiogroup" aria-label={t('health.mind.checkin')}>
      {MOODS.map((m) => (
        <button
          key={m.value}
          type="button"
          role="radio"
          aria-checked={current === m.value}
          className={current === m.value ? 'picked' : ''}
          onClick={() => onPick(m.value)}
        >
          <span aria-hidden="true">{m.face}</span>
          <small>{t(`health.mood.${m.value}` as MessageKey)}</small>
        </button>
      ))}
    </div>
  );
}

/** Mood check-in, a 7-day strip, reading picked for the mood, and people to call. No AI. */
export function MindPage() {
  const { t, language } = useLanguage();
  const { profile, record, error, run } = useHealthRecord();
  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const day = today();
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const moodOn = (d: string) => record.moods.find((m) => m.date === d)?.mood;
  const todayMood = moodOn(day);
  const lowDays = week.slice(-3).filter((d) => (moodOn(d) ?? 5) <= 2).length;

  return (
    <>
      {error && <p className="error">{error}</p>}

      <Section title={t('health.mind.checkin')}>
        <MoodPicker record={record} onPick={(m) => run((id) => services.health.setMood(id, day, m))} />
      </Section>

      <Section title={t('health.mind.week')}>
        <ol className="mood-week">
          {week.map((d) => {
            const m = moodOn(d);
            return (
              <li key={d} className={m ? `mood-${m}` : ''}>
                <span aria-hidden="true">{m ? MOODS[m - 1].face : '·'}</span>
                <small>{parseDate(d).toLocaleDateString(locale(), { weekday: 'short' })}</small>
                <span className="sr-only">{m ? t(`health.mood.${m}` as MessageKey) : '—'}</span>
              </li>
            );
          })}
        </ol>
        {lowDays >= 2 && <p className="alert alert-warn">{t('health.mind.lowStreak')}</p>}
      </Section>

      <Section title={t('health.mind.read')}>
        <ul className="list">
          {articlesForMood(todayMood).map((a) => (
            <li key={a.url} className="card article">
              <a
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                title={t('health.mind.opens', { source: a.source })}
              >
                <strong>{language === 'bn' ? a.title.bn : a.title.en}</strong>
              </a>
              <span className="badge badge-neutral">{a.source}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t('health.mind.talk')}>
        <div className="card talk">
          <p>
            <a className="call-number" href="tel:16263">
              {localDigits('16263', language)}
            </a>{' '}
            {t('health.mind.helpline')}
          </p>
          <p className="error">
            <a href="tel:999">{localDigits('999', language)}</a> — {t('health.mind.emergency')}
          </p>
          <Link to="/doctors?specialty=psychiatry">{t('health.mind.psychiatrist')}</Link>
        </div>
      </Section>
    </>
  );
}

/** Emoji for each mood value (1–5). */
export const MOOD_FACES: Record<Mood, string> = Object.fromEntries(MOODS.map((m) => [m.value, m.face])) as Record<
  Mood,
  string
>;
