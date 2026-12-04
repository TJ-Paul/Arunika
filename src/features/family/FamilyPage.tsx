import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { EmptyState, PageHeader, TextField } from '@/components/ui';
import { RELATIONS, relationWord, type Relation } from '@/domain/family/family';
import type { Gender } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeMessage } from '@/i18n/serviceMessages';
import { services } from '@/services/container';
import { FamilyError } from '@/services/familyService';
import { NeedProfile } from '../health/components';
import { FamilyMissedAlert } from './FamilyMissedAlert';
import { Choices } from '@/components/Choices';

/** "wife", "father"… for a relation, worded by the other person's gender. */
export function useRelationLabel() {
  const { t } = useLanguage();
  return (r: Relation, gender?: Gender) => t(`family.rel.${relationWord(r, gender)}` as MessageKey);
}

/**
 * Family connections: send a request by mobile number, answer requests,
 * and open a connected person's health summary.
 */
export function FamilyPage() {
  const { t } = useLanguage();
  const { profile } = useProfile();
  const label = useRelationLabel();
  const members = useAsync(async () => (profile ? services.family.list(profile.id) : []), [profile?.id]);
  const [error, setError] = useState<string>();

  if (!profile) return <NeedProfile />;
  const list = members.data ?? [];
  const incoming = list.filter((m) => m.incoming);
  const connected = list.filter((m) => m.link.status === 'accepted');
  const waiting = list.filter((m) => m.link.status === 'pending' && !m.incoming);

  const act = async (fn: () => Promise<unknown>) => {
    setError(undefined);
    try {
      await fn();
      members.reload();
    } catch (e) {
      setError(localizeMessage(e instanceof FamilyError ? e.message : 'Something went wrong. Please try again.'));
    }
  };

  return (
    <>
      <PageHeader title={t('family.title')} subtitle={t('family.subtitle')} />
      {error && <p className="error">{error}</p>}
      <FamilyMissedAlert />

      {incoming.length > 0 && (
        <section className="card">
          <h2>{t('family.requests')}</h2>
          {incoming.map((m) => (
            <div key={m.link.id} className="family-request">
              <p>
                {t('family.wantsToConnect', { name: m.profile.name, relation: label(m.relation, m.profile.gender) })}
              </p>
              <div className="row">
                <button type="button" onClick={() => act(() => services.family.accept(profile.id, m.link.id))}>
                  {t('family.accept')}
                </button>
                <ConfirmButton
                  className="secondary"
                  onConfirm={() => act(() => services.family.remove(profile.id, m.link.id))}
                >
                  {t('family.decline')}
                </ConfirmButton>
              </div>
            </div>
          ))}
        </section>
      )}

      <h2 className="section-title">{t('family.members')}</h2>
      {connected.length === 0 && waiting.length === 0 ? (
        <EmptyState message={t('family.none')} />
      ) : (
        <div className="grid-2">
          {connected.map((m) => (
            <Link key={m.link.id} to={`/family/${m.otherId}`} className="card card-link family-card">
              <span className="avatar" aria-hidden="true">
                {m.profile.name.charAt(0)}
              </span>
              <span>
                <strong>{m.profile.name}</strong>
                <span className="muted">{label(m.relation, m.profile.gender)}</span>
              </span>
              <span className="go">{t('family.view')} →</span>
            </Link>
          ))}
          {waiting.map((m) => (
            <div key={m.link.id} className="card family-card pending">
              <span className="avatar" aria-hidden="true">
                {m.profile.name.charAt(0)}
              </span>
              <span>
                <strong>{m.profile.name}</strong>
                <span className="muted">
                  {label(m.relation, m.profile.gender)} · {t('family.waiting')}
                </span>
              </span>
              <ConfirmButton onConfirm={() => act(() => services.family.remove(profile.id, m.link.id))}>
                {t('family.cancel')}
              </ConfirmButton>
            </div>
          ))}
        </div>
      )}

      <AddMember onAdd={(phone, relation) => act(() => services.family.request(profile.id, phone, relation))} />
      <p className="muted detail">{t('family.privacy')}</p>
    </>
  );
}

function AddMember({ onAdd }: { onAdd: (phone: string, relation: Relation) => Promise<void> }) {
  const { t } = useLanguage();
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState<Relation>('spouse');
  const [open, setOpen] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onAdd(phone, relation);
    setPhone('');
    setOpen(false);
  };

  if (!open) {
    return (
      <button type="button" className="add-toggle family-add" onClick={() => setOpen(true)}>
        + {t('family.add')}
      </button>
    );
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{t('family.add')}</h2>
      <p className="muted detail">{t('family.addText')}</p>
      <Choices
        legend={t('family.relation')}
        value={relation}
        options={RELATIONS.map((r) => ({ value: r, label: t(`family.pick.${r}` as MessageKey) }))}
        onChange={setRelation}
      />
      <TextField
        label={t('family.phone')}
        type="tel"
        value={phone}
        onChange={setPhone}
        placeholder={t('personal.profile.phoneHint')}
        required
      />
      <div className="row">
        <button type="submit">{t('family.send')}</button>
        <button type="button" className="secondary" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
