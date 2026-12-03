import { Link } from 'react-router-dom';
import { Card, PageHeader } from '@/components/ui';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

const SECTIONS: { to: string; key: string }[] = [
  { to: '/mother', key: 'mother' },
  { to: '/nearby', key: 'nearby' },
  { to: '/emergency', key: 'emergency' },
  { to: '/hospitals', key: 'hospitals' },
  { to: '/doctors', key: 'doctors' },
  { to: '/diagnostics', key: 'diagnostics' },
  { to: '/availability', key: 'availability' },
  { to: '/compare', key: 'compare' },
  { to: '/appointments', key: 'appointments' },
  { to: '/health-card', key: 'healthCard' },
];

export function HomePage() {
  const { t } = useLanguage();
  return (
    <>
      <PageHeader title={t('home.title')} subtitle={t('home.subtitle')} />
      <div className="grid-3">
        {SECTIONS.map((s) => (
          <Link key={s.to} to={s.to} className="card-link">
            <Card>
              <h3>{t(`home.${s.key}.title` as MessageKey)}</h3>
              <p className="muted">{t(`home.${s.key}.text` as MessageKey)}</p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
