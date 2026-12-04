import { EmptyState } from '@/components/ui';
import { TIPS, type Tip } from '@/domain/health/content';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { services } from '@/services/container';
import { NeedProfile, Section } from './components';
import { useHealthRecord } from './useHealthRecord';

/** One tip with its topic and a save toggle. Shared with the dashboard. */
export function TipCard({ tip, saved, onToggle }: { tip: Tip; saved: boolean; onToggle: () => void }) {
  const { t, language } = useLanguage();
  return (
    <article className={`card tip tip-${tip.topic}`}>
      <span className="tag">{t(`health.topic.${tip.topic}` as MessageKey)}</span>
      <p>{language === 'bn' ? tip.text.bn : tip.text.en}</p>
      <button type="button" className={saved ? '' : 'secondary'} aria-pressed={saved} onClick={onToggle}>
        {saved ? `★ ${t('health.dash.savedTip')}` : `☆ ${t('health.dash.saveTip')}`}
      </button>
    </article>
  );
}

/** The tips the person saved (from the tip card on Home). */
export function TipsPage() {
  const { t } = useLanguage();
  const { profile, record, run } = useHealthRecord();
  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const saved = TIPS.filter((tip) => record.savedTips.includes(tip.id));
  const toggle = (id: string) => run((pid) => services.health.toggleSavedTip(pid, id));

  return (
    <>
      <Section title={t('health.tips.saved')}>
        {saved.length === 0 ? (
          <EmptyState message={t('health.tips.noSaved')} />
        ) : (
          <div className="grid-3">
            {saved.map((tip) => (
              <TipCard key={tip.id} tip={tip} saved onToggle={() => toggle(tip.id)} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
