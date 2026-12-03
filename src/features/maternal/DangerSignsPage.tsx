import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { NEWBORN_DANGER_SIGNS, PREGNANCY_DANGER_SIGNS, type DangerSign } from '@/domain/maternal/dangerSigns';
import { EMERGENCY_NUMBERS } from '@/features/emergency/emergencyNumbers';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

type Who = 'pregnancy' | 'newborn';

/** `title` is a translation key; the page shows it in the current language. */
const LISTS: Record<Who, { title: MessageKey; signs: DangerSign[]; specialty: string }> = {
  pregnancy: { title: 'maternal.danger.tabMother', signs: PREGNANCY_DANGER_SIGNS, specialty: 'gynae' },
  newborn: { title: 'maternal.danger.tabNewborn', signs: NEWBORN_DANGER_SIGNS, specialty: 'paediatrics' },
};

/**
 * Danger-sign checklist, shown in the current UI language. Ticking ANY sign shows an urgent
 * "go to hospital now" panel with emergency numbers and the nearest hospitals.
 * Pure rules — no AI, no diagnosis.
 */
export function DangerSignsPage() {
  const { t, language } = useLanguage();
  const [who, setWho] = useState<Who>('pregnancy');
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const list = LISTS[who];
  const anyChecked = checked.size > 0;

  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <PageHeader title={t('maternal.danger.title')} subtitle={t('maternal.danger.subtitle')} />

      <div className="tabs">
        {(Object.keys(LISTS) as Who[]).map((w) => (
          <button
            key={w}
            className={w === who ? 'active' : ''}
            onClick={() => {
              setWho(w);
              setChecked(new Set());
            }}
          >
            {t(LISTS[w].title)}
          </button>
        ))}
      </div>

      {anyChecked && (
        <section className="alert alert-bad urgent">
          <h2>{t('maternal.danger.goNow')}</h2>
          <p>{t('maternal.danger.dontWait')}</p>
          <div className="row">
            {EMERGENCY_NUMBERS.slice(0, 2).map((n) => (
              <a key={n.number} href={`tel:${n.number}`} className="button">
                📞 {localDigits(n.number, language)} — {language === 'bn' ? n.nameBn : n.name}
              </a>
            ))}
            <Link to={`/nearby?emergency=1&specialty=${list.specialty}`} className="button">
              {t('maternal.danger.nearest')}
            </Link>
          </div>
        </section>
      )}

      <ul className="checklist">
        {list.signs.map((s) => (
          <li key={s.id}>
            <label>
              <input type="checkbox" checked={checked.has(s.id)} onChange={() => toggle(s.id)} />
              <span>
                <strong>{s[language]}</strong>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <p className="muted">{t('maternal.danger.disclaimer')}</p>
    </>
  );
}
