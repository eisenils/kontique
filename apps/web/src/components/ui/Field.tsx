import { useId, type ReactNode } from 'react';

interface ControlProps {
  id: string;
  'aria-invalid': boolean | undefined;
  'aria-describedby': string | undefined;
}

/**
 * Label + control + hint/error, wired for accessibility.
 * Usage: <Field label="Email" error={err}>{(p) => <Input type="email" {...p} />}</Field>
 */
export function Field({
  label,
  hint,
  error,
  optionalLabel,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  optionalLabel?: string;
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between text-sm font-semibold">
        {label}
        {optionalLabel ? (
          <span className="text-xs font-medium text-muted">{optionalLabel}</span>
        ) : null}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': message ? messageId : undefined,
      })}
      {message ? (
        <p id={messageId} className={error ? 'text-sm text-negative' : 'text-sm text-muted'}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
