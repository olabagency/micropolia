import { useId, type ComponentProps, type ReactNode } from 'react';

const BUTTON =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control px-5 py-2.5 text-center font-semibold disabled:opacity-60';

export const buttonStyles = {
  primary: `${BUTTON} bg-brand text-white shadow-card`,
  secondary: `${BUTTON} border border-field-line bg-field text-ink`,
};

type ButtonProps = ComponentProps<'button'> & { variant?: keyof typeof buttonStyles };

export function Button({ variant = 'primary', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles[variant]} {...props} />;
}

export function Card({ children }: { children: ReactNode }) {
  return <section className="rounded-card bg-card p-6 shadow-card sm:p-8">{children}</section>;
}

type FieldProps = Omit<ComponentProps<'input'>, 'id'> & { label: string; hint?: string };

export function Field({ label, hint, ...props }: FieldProps) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="min-h-11 w-full rounded-control border border-field-line bg-field px-4 text-base text-ink"
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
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
