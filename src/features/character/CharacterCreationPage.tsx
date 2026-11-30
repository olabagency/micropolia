import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Logo } from '../../components/Logo';
import { Stepper } from '../../components/Stepper';
import { Button, Card, ErrorMessage, Field } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { useSession } from '../auth/session';
import { useSignOut } from '../auth/useSignOut';
import { ThemePicker } from '../theme/ThemePicker';
import { AvatarImage } from './AvatarImage';
import { DEFAULT_AVATAR, withBody, type Avatar } from './avatar';
import { AvatarEditor } from './AvatarEditor';
import { characterErrorKey } from './format';
import { cleanName, isValidName, NAME_MAX } from './names';
import { charactersKey } from './queries';

const SEXES = ['male', 'female'] as const;
type Step = 'identity' | 'look' | 'confirm';
type Draft = { firstName: string; lastName: string; sex: Avatar['body'] | null; avatar: Avatar };

export function CharacterCreationPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = useSession()?.user.id;
  const signOut = useSignOut();
  const [step, setStep] = useState<Step>('identity');
  const [showErrors, setShowErrors] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    firstName: '',
    lastName: '',
    sex: null,
    avatar: DEFAULT_AVATAR,
  });
  const change = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    // Après un changement d'étape, le clavier et les lecteurs d'écran repartent du titre.
    if (firstRender.current) firstRender.current = false;
    else heading.current?.focus();
  }, [step]);

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await requireSupabase().rpc('create_character', {
        p_first_name: draft.firstName,
        p_last_name: draft.lastName,
        p_avatar: draft.avatar,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: charactersKey(userId) });
      await navigate('/', { replace: true });
    },
  });

  const fullName = `${cleanName(draft.firstName)} ${cleanName(draft.lastName)}`;
  const nameError = (name: string) =>
    showErrors && !isValidName(name) ? t('character.errors.invalid_name') : undefined;

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <ThemePicker />
      </header>
      <main className="grid gap-5">
        <Stepper current={2} />
        <Card>
          <h1 ref={heading} tabIndex={-1} className="text-2xl outline-none">
            {t(`character.${step}Title`)}
          </h1>
          <p className="mt-1 mb-5 text-muted">{t(`character.${step}Body`)}</p>

          {step === 'identity' && (
            <form
              noValidate
              className="grid gap-5"
              onSubmit={(event) => {
                event.preventDefault();
                const valid =
                  isValidName(draft.firstName) && isValidName(draft.lastName) && draft.sex;
                setShowErrors(!valid);
                if (valid) setStep('look');
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label={t('character.firstName')}
                  name="firstName"
                  autoComplete="off"
                  maxLength={NAME_MAX}
                  value={draft.firstName}
                  error={nameError(draft.firstName)}
                  onChange={(event) => change({ firstName: event.target.value })}
                />
                <Field
                  label={t('character.lastName')}
                  name="lastName"
                  autoComplete="off"
                  maxLength={NAME_MAX}
                  value={draft.lastName}
                  error={nameError(draft.lastName)}
                  onChange={(event) => change({ lastName: event.target.value })}
                />
              </div>
              <p className="text-sm text-muted">{t('character.nameHint')}</p>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">{t('character.sex')}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {SEXES.map((sex) => (
                    <label
                      key={sex}
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control border-2 border-line px-4 py-2 has-checked:border-link has-checked:bg-memoire-tint has-checked:text-memoire-text"
                    >
                      <input
                        type="radio"
                        name="sex"
                        className="size-4 accent-link"
                        checked={draft.sex === sex}
                        onChange={() => change({ sex, avatar: withBody(draft.avatar, sex) })}
                      />
                      <span className="text-sm font-semibold">{t(`character.sexes.${sex}`)}</span>
                    </label>
                  ))}
                </div>
                {showErrors && !draft.sex && (
                  <p role="alert" className="mt-2 text-sm text-danger">
                    {t('character.sexMissing')}
                  </p>
                )}
              </fieldset>
              <Button type="submit">{t('common.next')}</Button>
            </form>
          )}

          {step === 'look' && (
            <div className="grid gap-5">
              <AvatarEditor value={draft.avatar} onChange={(avatar) => change({ avatar })} />
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => setStep('identity')}>
                  {t('common.back')}
                </Button>
                <Button onClick={() => setStep('confirm')}>{t('common.next')}</Button>
              </div>
            </div>
          )}

          {step === 'confirm' && draft.sex && (
            <div className="grid justify-items-center gap-5">
              <AvatarImage avatar={draft.avatar} className="aspect-[4/11] w-40 rounded-card" />
              <div className="text-center">
                <p className="font-title text-2xl font-extrabold break-words text-heading">
                  {fullName}
                </p>
                <p className="text-muted">
                  {t(`character.level.${draft.sex}`)} · {t('character.startingAge')}
                </p>
              </div>
              <p className="rounded-control bg-social-tint px-4 py-3 text-sm text-social-text">
                {t('character.permanent')}
              </p>
              {create.error && (
                <ErrorMessage>{t(characterErrorKey(create.error.message))}</ErrorMessage>
              )}
              <div className="grid w-full gap-3 sm:grid-cols-2">
                <Button
                  variant="secondary"
                  disabled={create.isPending}
                  onClick={() => {
                    create.reset();
                    setStep('identity');
                  }}
                >
                  {t('character.edit')}
                </Button>
                <Button disabled={create.isPending} onClick={() => create.mutate()}>
                  {t(create.isPending ? 'common.loading' : 'character.submit')}
                </Button>
              </div>
            </div>
          )}
        </Card>
        <button
          type="button"
          className="mx-auto min-h-11 text-sm font-semibold text-link underline"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          {t('common.signOut')}
        </button>
      </main>
    </div>
  );
}
