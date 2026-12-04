import { GlassTabs } from '@/components/glass/Glass';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { bmi, bmiCategory, latestMeasurements } from '@/domain/health/body';
import { checkupStatus, sortByDue } from '@/domain/health/checkups';
import { isActiveOn } from '@/domain/health/meds';
import { gestationalAge } from '@/domain/maternal/pregnancy';
import { useAsync } from '@/hooks/useAsync';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { daysBetween, formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';

/**
 * One card with everything a doctor needs first: blood group, allergies
 * (severe ones highlighted), conditions, current medicines, latest
 * measurements, last visit, next check-up, pregnancy and emergency contact.
 * Shareable in one tap (phone share sheet, or copy as text) and printable.
 * Uses the structured health record, falling back to the profile's free text.
 */
export function HealthCardPage() {
  const { profile } = useProfile();
  const { t, language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [who, setWho] = useState<string>();
  const family = useAsync(
    async () => (profile ? (await services.family.list(profile.id)).filter((m) => m.link.status === 'accepted') : []),
    [profile?.id],
  );
  const member = family.data?.find((m) => m.otherId === who);
  const data = useAsync(async () => {
    if (!profile) return undefined;
    if (member) {
      const r = await services.family.records(profile.id, member.otherId);
      return [r.maternal, r.health] as const;
    }
    return Promise.all([services.maternal.load(profile.id), services.health.load(profile.id)]);
  }, [profile?.id, member?.otherId]);

  if (!profile) {
    return <EmptyState message={t('personal.card.needProfile')} />;
  }

  const person = member?.profile ?? profile;
  const isMe = !member;
  const [maternal, health] = data.data ?? [];
  const pregnancy = maternal && services.maternal.activePregnancy(maternal);
  const age = person.dob ? Math.floor(daysBetween(person.dob, today()) / 365.25) : undefined;
  const day = today();

  const allergies = health?.allergies.length
    ? health.allergies.map((a) => `${a.substance} (${t(`health.sev.${a.severity}` as MessageKey)})`).join(', ')
    : person.allergies;
  const severe = health?.allergies.filter((a) => a.severity === 'severe') ?? [];
  const conditions = health?.conditions.length ? health.conditions.map((c) => c.name).join(', ') : person.conditions;
  const activeMeds = health?.medications.filter((m) => isActiveOn(m, day)) ?? [];
  const medicines = activeMeds.length
    ? activeMeds.map((m) => [m.name, m.dose, m.times.join('/')].filter(Boolean).join(' ')).join(', ')
    : person.medications;
  const latest = health ? latestMeasurements(health.measurements) : {};
  const body = [
    latest.weightKg && `${latest.weightKg} kg`,
    latest.weightKg &&
      latest.heightCm &&
      `BMI ${bmi(latest.weightKg, latest.heightCm)} (${t(`health.bmi.${bmiCategory(bmi(latest.weightKg, latest.heightCm))}` as MessageKey)})`,
    latest.bpSystolic && `BP ${latest.bpSystolic}/${latest.bpDiastolic}`,
    latest.sugar && `${t('health.life.sugar')} ${latest.sugar}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const lastVisit = health && [...health.visits].sort((a, b) => b.date.localeCompare(a.date))[0];
  const nextCheckup = health && sortByDue(health.checkups)[0];
  const pregnancyText =
    pregnancy &&
    t('personal.card.pregnancyValue', {
      week: gestationalAge(pregnancy.edd, today()).weeks,
      date: formatDate(pregnancy.edd),
    }) + (pregnancy.riskNotes ? ` · ${pregnancy.riskNotes}` : '');
  const contact = person.emergencyContact && `${person.emergencyContact.name} · ${person.emergencyContact.phone}`;

  const rows: [string, string | undefined][] = [
    [t('personal.profile.allergies'), allergies],
    [t('personal.card.conditions'), conditions],
    [t('personal.profile.medicines'), medicines],
    [t('health.card.latest'), body || undefined],
    [
      t('health.card.lastVisit'),
      lastVisit &&
        [formatDate(lastVisit.date), lastVisit.doctorName, lastVisit.diagnosis ?? lastVisit.reason].join(' · '),
    ],
    [
      t('health.card.checkups'),
      nextCheckup && `${nextCheckup.title} · ${formatDate(checkupStatus(nextCheckup, day).due)}`,
    ],
    ...(pregnancyText ? ([[t('personal.card.pregnancy'), pregnancyText]] as [string, string][]) : []),
    [t('personal.profile.emergencyContact'), contact],
  ];

  /** Plain-text version for the share sheet / clipboard. */
  const asText = () =>
    [
      t('health.card.shareTitle', { name: person.name }),
      [person.phone, age !== undefined && t('personal.card.age', { n: age })].filter(Boolean).join(' · '),
      `${t('personal.profile.bloodGroup')}: ${person.bloodGroup ?? t('personal.card.unknown')}`,
      ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
      `— Arunika · ${formatDate(day)}`,
    ].join('\n');

  const share = async () => {
    const text = asText();
    try {
      if (navigator.share) {
        await navigator.share({ title: t('health.card.shareTitle', { name: person.name }), text });
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // user closed the sheet
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      window.print();
    }
  };

  return (
    <>
      <PageHeader
        title={t('personal.card.title')}
        subtitle={t('personal.card.subtitle')}
        actions={
          <>
            {isMe && <Link to="/health/records">{t('personal.card.edit')}</Link>}
            <button type="button" onClick={share}>
              ↗ {t('health.card.share')}
            </button>
            <button
              type="button"
              className="secondary"
              aria-label={t('personal.card.printAria')}
              onClick={() => window.print()}
            >
              {t('personal.card.print')}
            </button>
          </>
        }
      />
      {(family.data?.length ?? 0) > 0 && (
        <GlassTabs className="card-who" label={t('personal.card.whose')} routeKey={who ?? 'me'}>
          <button type="button" className={isMe ? 'active' : ''} onClick={() => setWho(undefined)}>
            {t('personal.card.me')}
          </button>
          {family.data!.map((m) => (
            <button
              key={m.otherId}
              type="button"
              className={who === m.otherId ? 'active' : ''}
              onClick={() => setWho(m.otherId)}
            >
              {m.profile.name}
            </button>
          ))}
        </GlassTabs>
      )}
      {copied && (
        <p className="success" role="status">
          {t('health.card.copied')}
        </p>
      )}
      <article className="health-card">
        <header>
          <span className="brand">{t('personal.card.brand')}</span>
          <span>{t('personal.card.heading')}</span>
        </header>
        <h2>{person.name}</h2>
        <p className="muted">
          {person.phone}
          {age !== undefined && ` · ${t('personal.card.age', { n: age })}`}
          {person.dob && ` · ${t('personal.card.born', { date: formatDate(person.dob) })}`}
        </p>
        <div className="hc-blood">
          <span>{t('personal.profile.bloodGroup')}</span>
          <strong>{person.bloodGroup ?? t('personal.card.unknown')}</strong>
        </div>
        {severe.length > 0 && (
          <p className="hc-severe">
            ⚠ {t('health.card.severeAllergy')}: {severe.map((a) => a.substance).join(', ')}
          </p>
        )}
        {rows.map(([label, value]) => (
          <div className="hc-row" key={label}>
            <span>{label}</span>
            <strong>{value || '—'}</strong>
          </div>
        ))}
        <footer className="muted">
          {t('personal.card.footer', {
            date: formatDate(today()),
            emergency: localDigits('999', language),
            helpline: localDigits('16263', language),
          })}
        </footer>
      </article>
    </>
  );
}
