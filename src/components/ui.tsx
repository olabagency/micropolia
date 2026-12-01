import { motion, type HTMLMotionProps } from 'motion/react';
import { useId, type ComponentProps, type ReactNode } from 'react';

const BUTTON =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control px-5 py-2.5 text-center font-semibold disabled:opacity-60';

export const buttonStyles = {
  // Relief sous le bouton : il « s'enfonce » à l'appui (voir whileTap plus bas).
  primary: `${BUTTON} bg-brand text-white shadow-[0_4px_0_0_rgb(24_18_80/45%)]`,
  secondary: `${BUTTON} border border-field-line bg-field text-ink shadow-[0_3px_0_0_var(--field-line)]`,
};

type ButtonProps = HTMLMotionProps<'button'> & { variant?: keyof typeof buttonStyles };

export function Button({ variant = 'primary', type = 'button', ...props }: ButtonProps) {
  return (
    <motion.button
      type={type}
      className={buttonStyles[variant]}
      whileHover={props.disabled ? undefined : { y: -1 }}
      whileTap={props.disabled ? undefined : { y: 3, scale: 0.98 }}
      {...props}
    />
  );
}

export function Card({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-card border-2 border-line bg-card p-6 shadow-[0_5px_0_0_var(--line)] sm:p-8">
      {children}
    </section>
  );
}

type FieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  hint?: string;
  error?: string;
  /** Bouton placé au bout du champ. */
  action?: ReactNode;
};

export function Field({ label, hint, error, action, ...props }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          aria-describedby={describedBy || undefined}
          aria-invalid={error ? true : undefined}
          className="min-h-11 w-full min-w-0 rounded-control border border-field-line bg-field px-4 text-base text-ink aria-invalid:border-danger"
          {...props}
        />
        {action}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-control bg-danger-tint px-4 py-3 text-sm text-danger">
      {children}
    </p>
  );
}
