import { useState } from 'react';
import { BAR_MAX, DESTINATIONS, resetLayout, saveLayout, useAppLayout, type AppLayout } from '@/app/appLayout';
import { Icon } from '@/components/icons';
import { PageHeader } from '@/components/ui';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

type Place = 'bar' | 'home' | 'hidden';
const PLACES: Place[] = ['bar', 'home', 'hidden'];
const PLACE_LABEL: Record<Place, MessageKey> = {
  bar: 'settings.placeBar',
  home: 'settings.placeHome',
  hidden: 'settings.placeHidden',
};
const SECTION_LABEL: Record<Place, MessageKey> = {
  bar: 'settings.barSection',
  home: 'settings.homeSection',
  hidden: 'settings.hiddenSection',
};

/**
 * Settings: put each service in exactly one place — the bar (bottom bar on
 * phones, top menu on laptops), Home, or hidden — and set the order.
 */
export function SettingsPage() {
  const { t } = useLanguage();
  const { owner, layout: saved, allowed } = useAppLayout();
  const [layout, setLayout] = useState<AppLayout>(saved);
  const [note, setNote] = useState<string>();

  const options = DESTINATIONS.filter((d) => allowed(d.key));
  const placeOf = (k: string): Place => (layout.bar.includes(k) ? 'bar' : layout.home.includes(k) ? 'home' : 'hidden');
  const commit = (next: AppLayout) => {
    setLayout(next);
    saveLayout(owner, next);
    setNote(t('settings.saved'));
    window.setTimeout(() => setNote(undefined), 1500);
  };
  const place = (k: string, to: Place) => {
    if (to === 'bar' && !layout.bar.includes(k) && layout.bar.filter(allowed).length >= BAR_MAX) {
      setNote(t('settings.barFull'));
      return;
    }
    const bar = layout.bar.filter((x) => x !== k);
    const home = layout.home.filter((x) => x !== k);
    commit({ bar: to === 'bar' ? [...bar, k] : bar, home: to === 'home' ? [...home, k] : home });
  };
  const move = (where: 'bar' | 'home', k: string, by: -1 | 1) => {
    const list = [...layout[where]];
    const i = list.indexOf(k);
    const j = i + by;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    commit({ ...layout, [where]: list });
  };

  const section = (where: Place) => {
    const keys =
      where === 'hidden'
        ? options.filter((d) => placeOf(d.key) === 'hidden').map((d) => d.key)
        : layout[where].filter(allowed);
    if (keys.length === 0 && where === 'hidden') return null;
    return (
      <section className="card settings-card" key={where}>
        <h2>{t(SECTION_LABEL[where])}</h2>
        <ul className="tile-settings">
          {keys.map((k, i) => {
            const d = options.find((o) => o.key === k);
            if (!d) return null;
            return (
              <li key={k}>
                <span className={`orb tone-${d.tone}`}>
                  <Icon name={d.icon} size={20} />
                </span>
                <span className="tile-name">{t(d.label)}</span>
                <span className="place-pick" role="group" aria-label={t(d.label)}>
                  {PLACES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={placeOf(k) === p ? 'on' : ''}
                      aria-pressed={placeOf(k) === p}
                      onClick={() => place(k, p)}
                    >
                      {t(PLACE_LABEL[p])}
                    </button>
                  ))}
                </span>
                {where !== 'hidden' && (
                  <span className="tile-move">
                    <button
                      type="button"
                      className="secondary"
                      disabled={i === 0}
                      aria-label={t('settings.up')}
                      onClick={() => move(where, k, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      disabled={i === keys.length - 1}
                      aria-label={t('settings.down')}
                      onClick={() => move(where, k, 1)}
                    >
                      ↓
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.layoutText')}
        actions={note && <span className="badge badge-ok">{note}</span>}
      />
      <div className="settings-grid">
        {section('bar')}
        {section('home')}
        {section('hidden')}
      </div>
      <button
        type="button"
        className="link"
        onClick={() => {
          resetLayout(owner);
          window.location.reload();
        }}
      >
        {t('settings.reset')}
      </button>
    </>
  );
}
