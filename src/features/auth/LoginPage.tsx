import { useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { DEMO_DOCTORS, DEMO_PATIENT_ACCOUNTS } from '@/data/seed/demoAccounts';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeMessage } from '@/i18n/serviceMessages';
import { services } from '@/services/container';
import { AuthError } from '@/services/authService';
import type { Gender } from '@/domain/types';
import { Choices } from '@/components/Choices';

type Mode = 'choose' | 'signin' | 'create';

/**
 * First screen of the app (full screen, outside the normal layout):
 * sign in, create an account, or continue as a guest.
 * DEMO only: accounts are hard-coded or created on this device, and all data
 * stays on this device. No real security.
 */
export function LoginPage() {
  const { t, language, setLanguage } = useLanguage();
  const { profile, doctor, ready } = useProfile();
  const [mode, setMode] = useState<Mode>('choose');

  // Already signed in: go where that person works. (Guests may come here to sign in.)
  if (!ready) return null;
  if (doctor) return <Navigate to="/doctor" replace />;
  if (profile) return <Navigate to="/health" replace />;

  return (
    <div className="welcome">
      <div className="ambient" aria-hidden="true" />
      <button type="button" className="ghost welcome-lang" onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}>
        {t('nav.language')}
      </button>

      <main className="welcome-inner">
        <header className="welcome-brand">
          <span className="brand-mark" aria-hidden="true" />
          <h1>{language === 'bn' ? 'অরুণিকা' : 'Arunika'}</h1>
          <p>{t('home.title')}</p>
        </header>

        {mode === 'choose' && <Choose onPick={setMode} />}
        {mode === 'signin' && (
          <Panel title={t('personal.auth.title')} onBack={() => setMode('choose')}>
            <SignInForm />
          </Panel>
        )}
        {mode === 'create' && (
          <Panel title={t('personal.auth.createTitle')} onBack={() => setMode('choose')}>
            <CreateForm />
          </Panel>
        )}

        <p className="welcome-note">{t('personal.auth.deviceNote')}</p>
      </main>
    </div>
  );
}

/** The three choices. */
function Choose({ onPick }: { onPick: (m: Mode) => void }) {
  const { t } = useLanguage();
  const { continueAsGuest } = useProfile();
  const navigate = useNavigate();
  return (
    <div className="welcome-actions">
      <button type="button" onClick={() => onPick('signin')}>
        {t('personal.auth.signIn')}
      </button>
      <button type="button" className="secondary" onClick={() => onPick('create')}>
        {t('personal.auth.create')}
      </button>
      <button
        type="button"
        className="link"
        onClick={async () => {
          await continueAsGuest();
          navigate('/', { replace: true });
        }}
      >
        {t('personal.auth.guest')}
      </button>
    </div>
  );
}

function Panel({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <section className="welcome-panel">
      <div className="welcome-panel-head">
        <button type="button" className="link" onClick={onBack}>
          ← {t('common.back')}
        </button>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

const errorText = (err: unknown) =>
  localizeMessage(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.');

/** Mobile number + password, with the demo accounts listed below (tap to fill). */
function SignInForm() {
  const { t, language } = useLanguage();
  const { login } = useProfile();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [resetDone, setResetDone] = useState(false);
  const samples = services.samples.list();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      const role = await login(phone, password);
      navigate(role === 'doctor' ? '/doctor' : '/health', { replace: true });
    } catch (err) {
      setError(errorText(err));
    }
  };

  const fill = (p: string, pw: string) => {
    setPhone(p);
    setPassword(pw);
    setError(undefined);
  };

  return (
    <>
      <form className="form card" onSubmit={submit}>
        <label className="field">
          <span>{t('personal.profile.mobile')}</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="username"
            value={phone}
            placeholder={t('personal.profile.phoneHint')}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>{t('personal.auth.password')}</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit">{t('personal.auth.signIn')}</button>
      </form>

      {/* Demo accounts: tap to fill the form. */}
      <section className="card demo-accounts">
        <h3>{t('personal.auth.demoTitle')}</h3>
        <p className="muted">{t('personal.auth.demoText')}</p>

        <h4>{t('personal.auth.patients')}</h4>
        <div className="demo-list">
          {DEMO_PATIENT_ACCOUNTS.map((a) => {
            const s = samples.find((x) => x.profile.id === a.patientId);
            return (
              <button key={a.phone} type="button" className="demo-item" onClick={() => fill(a.phone, a.password)}>
                <strong>{s?.profile.name}</strong>
                {s && <span className="muted">{s.summary[language]}</span>}
                <code>
                  {localDigits(a.phone, language)} · {a.password}
                </code>
                <span className="muted">
                  {t('personal.auth.demoCode', { code: localDigits(a.accessCode, language) })}
                </span>
              </button>
            );
          })}
        </div>

        <h4>{t('personal.auth.doctors')}</h4>
        <div className="demo-list">
          {DEMO_DOCTORS.map((d) => (
            <button key={d.phone} type="button" className="demo-item doctor" onClick={() => fill(d.phone, d.password)}>
              <strong>{d.name}</strong>
              <span className="muted">
                {d.specialty[language]} · {t('personal.auth.demoPatients', { list: d.patients[language] })}
              </span>
              <code>
                {localDigits(d.phone, language)} · {d.password}
              </code>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="link"
          onClick={async () => {
            await services.samples.reset();
            setResetDone(true);
          }}
        >
          {t('personal.samples.reset')}
        </button>
        {resetDone && <p className="success">{t('personal.samples.resetDone')}</p>}
      </section>
    </>
  );
}

/** New patient account on this device: name, mobile number, password. */
function CreateForm() {
  const { t } = useLanguage();
  const { register } = useProfile();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('female');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      await register({ name, phone, password, gender });
      navigate('/profile', { replace: true }); // add blood group, allergies etc.
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <form className="form card" onSubmit={submit}>
      <label className="field">
        <span>{t('personal.profile.fullName')}</span>
        <input value={name} autoComplete="name" onChange={(e) => setName(e.target.value)} required />
      </label>
      <Choices
        legend={t('gender.label')}
        value={gender}
        options={(['female', 'male', 'other'] as const).map((g) => ({ value: g, label: t(`gender.${g}`) }))}
        onChange={setGender}
      />
      <label className="field">
        <span>{t('personal.profile.mobile')}</span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="username"
          value={phone}
          placeholder={t('personal.profile.phoneHint')}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
      </label>
      <label className="field">
        <span>{t('personal.auth.password')}</span>
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit">{t('personal.auth.create')}</button>
    </form>
  );
}
