import { isAuthError } from '@supabase/supabase-js';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button, ErrorMessage } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { authErrorKey } from './authErrors';
import { confirmationUrl } from './constants';

export function ResendConfirmation({ email }: { email: string }) {
  const { t } = useTranslation();
  const resend = useMutation({
    mutationFn: async () => {
      const { error } = await requireSupabase().auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: confirmationUrl() },
      });
      if (error) throw error;
    },
  });

  return (
    <div className="grid gap-3">
      <Button variant="secondary" disabled={resend.isPending} onClick={() => resend.mutate()}>
        {t('checkEmail.resend')}
      </Button>
      {resend.isSuccess && (
        <p role="status" className="text-sm text-muted">
          {t('checkEmail.resent')}
        </p>
      )}
      {resend.error && (
        <ErrorMessage>
          {t(authErrorKey(isAuthError(resend.error) ? resend.error.code : undefined))}
        </ErrorMessage>
      )}
    </div>
  );
}
