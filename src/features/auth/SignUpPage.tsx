import { isAuthError } from '@supabase/supabase-js';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { CenteredPage } from '../../components/CenteredPage';
import { Button, ErrorMessage, Field } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { authErrorKey } from './authErrors';
import { confirmationUrl, MIN_PASSWORD_LENGTH } from './constants';

type Step = 'age' | 'refused' | 'form';

export function SignUpPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('age');

  if (step === 'refused') {
    return (
      <CenteredPage title={t('age.refusedTitle')}>
        <p className="text-muted">{t('age.refusedBody')}</p>
      </CenteredPage>
    );
  }
  if (step === 'form') return <SignUpForm />;
  return (
    <CenteredPage title={t('age.title')}>
      <p className="text-muted">{t('age.body')}</p>
      <div className="grid gap-3">
        <Button onClick={() => setStep('form')}>{t('age.adult')}</Button>
        <Button variant="secondary" onClick={() => setStep('refused')}>
          {t('age.minor')}
        </Button>
      </div>
      <p className="text-sm text-muted">{t('age.note')}</p>
      <SignInLink />
    </CenteredPage>
  );
}

function SignUpForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
    <CenteredPage title={t('signUp.title')}>
      <p className="text-sm text-muted">{t('signUp.attested')}</p>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          signUp.mutate({
            email: String(form.get('email')).trim(),
            password: String(form.get('password')),
          });
        }}
      >
        <Field label={t('fields.email')} name="email" type="email" autoComplete="email" required />
        <Field
          label={t('fields.password')}
          hint={t('fields.passwordHint', { min: MIN_PASSWORD_LENGTH })}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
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
    </CenteredPage>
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
