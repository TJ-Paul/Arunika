import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { PageHeader } from '@/components/ui';
import { DEMO_DOCTORS, DEMO_PATIENT_ACCOUNTS } from '@/data/seed/demoAccounts';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeMessage } from '@/i18n/serviceMessages';
import { services } from '@/services/container';
import { AuthError } from '@/services/authService';

/**
 * DEMO sign-in for patients and doctors (hard-coded accounts, no real
 * security). The demo accounts are listed below the form so anyone viewing
 * the showcase can tap one to fill it in.
 */
export function LoginPage() {
  const { t, language } = useLanguage();
  const { profile, doctor, login, ready } = useProfile();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [resetDone, setResetDone] = useState(false);
  const samples = services.samples.list();

  // Already signed in: go where that person works.
  if (!ready) return null;
  if (doctor) return <Navigate to="/doctor" replace />;
  if (profile) return <Navigate to="/health" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      const role = await login(phone, password);
      navigate(role === 'doctor' ? '/doctor' : '/health', { replace: true });
    } catch (err) {
      setError(localizeMessage(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.'));
    }
  };

  const fill = (p: string, pw: string) => {
    setPhone(p);
    setPassword(pw);
    setError(undefined);
  };

  return (
    <>
      <PageHeader title={t('personal.auth.title')} subtitle={t('personal.auth.subtitle')} />
      <form className="form card narrow" onSubmit={submit}>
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
              </button>
            );
          })}
        </div>

        <h4>{t('personal.auth.doctors')}</h4>
        <div className="demo-list">
          {DEMO_DOCTORS.map((d) => (
            <button key={d.phone} type="button" className="demo-item doctor" onClick={() => fill(d.phone, d.password)}>
              <strong>{d.name}</strong>
              <span className="muted">{d.specialty[language]}</span>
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
