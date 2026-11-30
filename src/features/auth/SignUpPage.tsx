import { isAuthError } from '@supabase/supabase-js';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { AuthLayout } from '../../components/AuthLayout';
import { Stepper } from '../../components/Stepper';
import { Button, ErrorMessage, Field } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { authErrorKey } from './authErrors';
import { confirmationUrl, MIN_PASSWORD_LENGTH } from './constants';
import { PasswordField } from './PasswordField';

type Step = 'age' | 'refused' | 'form';

export function SignUpPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('age');

  if (step === 'refused') {
    return (
      <AuthLayout title={t('age.refusedTitle')}>
        <p className="text-muted">{t('age.refusedBody')}</p>
      </AuthLayout>
    );
  }
  if (step === 'form') return <SignUpForm />;
  return (
    <AuthLayout title={t('age.title')} top={<Stepper current={0} />}>
      <p className="text-muted">{t('age.body')}</p>
      <div className="grid gap-3">
        <Button onClick={() => setStep('form')}>{t('age.adult')}</Button>
        <Button variant="secondary" onClick={() => setStep('refused')}>
          {t('age.minor')}
        </Button>
      </div>
      <p className="text-sm text-muted">{t('age.note')}</p>
      <SignInLink />
    </AuthLayout>
  );
}

function SignUpForm() {
  const { t } = useTranslation();
  // Adresse saisie sur la page de présentation, le cas échéant.
  const typed = (useLocation().state as { email?: unknown } | null)?.email;
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const tooShort = password.length < MIN_PASSWORD_LENGTH;
  const mismatch = confirmation !== password;
  const signUp = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { data, error } = await requireSupabase().auth.signUp({
        email,
        password,
        // Le serveur refuse l'inscription sans cette attestation.
        options: { emailRedirectTo: confirmationUrl(), data: { adult_attested: true } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data, { email }) => {
      // Même écran si l'adresse a déjà un compte, pour ne pas le révéler.
      if (!data.session) void navigate('/verifier-email', { state: { email }, replace: true });
    },
  });

  return (
    <AuthLayout title={t('signUp.title')} top={<Stepper current={1} />}>
      <p className="text-sm text-muted">{t('signUp.attested')}</p>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (tooShort || mismatch) return;
          const form = new FormData(event.currentTarget);
          signUp.mutate({ email: String(form.get('email')).trim(), password });
        }}
      >
        <Field
          label={t('fields.email')}
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={typeof typed === 'string' ? typed : undefined}
          required
        />
        <PasswordField
          label={t('fields.password')}
          hint={
            tooShort
              ? t('fields.passwordRemaining', {
                  min: MIN_PASSWORD_LENGTH,
                  count: MIN_PASSWORD_LENGTH - password.length,
                })
              : t('fields.passwordLongEnough')
          }
          error={submitted && tooShort ? t('fields.passwordTooShort') : undefined}
          name="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <PasswordField
          label={t('fields.confirmation')}
          error={submitted && mismatch ? t('fields.mismatch') : undefined}
          name="confirmation"
          autoComplete="new-password"
          required
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        {signUp.error && (
          <ErrorMessage>
            {t(authErrorKey(isAuthError(signUp.error) ? signUp.error.code : undefined))}
          </ErrorMessage>
        )}
        <Button type="submit" disabled={signUp.isPending}>
          {t(signUp.isPending ? 'common.loading' : 'signUp.submit')}
        </Button>
      </form>
      <SignInLink />
    </AuthLayout>
  );
}

function SignInLink() {
  const { t } = useTranslation();
  return (
    <p className="text-sm text-muted">
      {t('signUp.haveAccount')}{' '}
      <Link to="/connexion" className="font-semibold text-link underline">
        {t('signUp.link')}
      </Link>
    </p>
  );
}
