import { isAuthError } from '@supabase/supabase-js';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AuthLayout } from '../../components/AuthLayout';
import { Button, buttonStyles, ErrorMessage, Field } from '../../components/ui';
import { isLocalMode, requireSupabase } from '../../lib/supabase';
import { authErrorKey } from './authErrors';
import { PasswordField } from './PasswordField';
import { ResendConfirmation } from './ResendConfirmation';

export function SignInPage() {
  const { t } = useTranslation();
  const signIn = useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const { error } = await requireSupabase().auth.signInWithPassword(credentials);
      if (error) throw error;
    },
  });
  const errorCode = isAuthError(signIn.error) ? signIn.error.code : undefined;

  return (
    <AuthLayout title={t('signIn.title')}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          signIn.mutate({
            email: String(form.get('email')).trim(),
            password: String(form.get('password')),
          });
        }}
      >
        <Field label={t('fields.email')} name="email" type="email" autoComplete="email" required />
        <PasswordField
          label={t('fields.password')}
          name="password"
          autoComplete="current-password"
          required
        />
        {signIn.error && <ErrorMessage>{t(authErrorKey(errorCode))}</ErrorMessage>}
        <Button type="submit" disabled={signIn.isPending}>
          {t(signIn.isPending ? 'common.loading' : 'signIn.submit')}
        </Button>
      </form>
      {isLocalMode && (
        // `npm run dev` sert l'app reliée à Supabase sur ce port.
        <a href="http://localhost:5173/connexion" className={buttonStyles.secondary}>
          {t('signIn.online')}
        </a>
      )}
      {errorCode === 'email_not_confirmed' && signIn.variables && (
        <ResendConfirmation email={signIn.variables.email} />
      )}
      <p className="text-sm text-muted">
        {t('signIn.noAccount')}{' '}
        <Link to="/inscription" className="font-semibold text-link underline">
          {t('signIn.link')}
        </Link>
      </p>
    </AuthLayout>
  );
}
