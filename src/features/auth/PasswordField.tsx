import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from '../../components/ui';

type Props = Omit<ComponentProps<typeof Field>, 'type' | 'action'>;

export function PasswordField(props: Props) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      spellCheck={false}
      autoCapitalize="none"
      action={
        <button
          type="button"
          aria-pressed={visible}
          aria-label={t('fields.showPassword', { field: props.label })}
          onClick={() => setVisible(!visible)}
          className="grid size-11 shrink-0 place-items-center rounded-control border border-field-line bg-field text-muted"
        >
          <Icon aria-hidden size={18} />
        </button>
      }
    />
  );
}
