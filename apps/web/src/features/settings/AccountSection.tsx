import { zodResolver } from '@hookform/resolvers/zod';
import {
  changePasswordSchema,
  PASSWORD_MIN_LENGTH,
  type ChangePasswordInput,
} from '@kontique/shared';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';

export interface AccountSectionProps {
  email?: string;
  onLogout?: () => void;
  /** Resolves to true when the password was changed, so the form can be cleared. */
  onChangePassword?: (values: ChangePasswordInput) => Promise<boolean>;
  /** Already translated messages. */
  error?: string;
  success?: string;
}

export function AccountSection({
  email = '',
  onLogout,
  onChangePassword,
  error,
  success,
}: AccountSectionProps) {
  const { t } = useTranslation();
  const { register, handleSubmit, reset, formState } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const { errors, isSubmitting } = formState;
  const hint = t('settings.account.newPasswordHint', { count: PASSWORD_MIN_LENGTH });

  const submit = handleSubmit(async (values) => {
    if (await onChangePassword?.(values)) reset();
  });

  return (
    <Card className="mt-4">
      <h2 className="font-bold">{t('settings.account.title')}</h2>
      {email ? (
        <p className="text-sm break-all text-muted">
          {t('settings.account.signedInAs', { email })}
        </p>
      ) : null}

      <form onSubmit={(event) => void submit(event)} className="mt-5 flex max-w-sm flex-col gap-4">
        {/* Tells password managers which login is being updated. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <Field
          label={t('settings.account.currentPassword')}
          error={errors.currentPassword ? t('settings.account.required') : undefined}
        >
          {(props) => (
            <Input
              {...props}
              {...register('currentPassword')}
              type="password"
              autoComplete="current-password"
            />
          )}
        </Field>
        <Field
          label={t('settings.account.newPassword')}
          hint={hint}
          error={errors.newPassword ? hint : undefined}
        >
          {(props) => (
            <Input
              {...props}
              {...register('newPassword')}
              type="password"
              autoComplete="new-password"
            />
          )}
        </Field>
        {error ? (
          <p role="alert" className="text-sm font-medium text-negative">
            {error}
          </p>
        ) : null}
        {success ? (
          <p role="status" className="text-sm font-medium text-positive">
            {success}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {t('settings.account.change')}
        </Button>
      </form>

      <Button variant="secondary" size="lg" className="mt-6 w-full sm:w-auto" onClick={onLogout}>
        {t('settings.account.logout')}
      </Button>
    </Card>
  );
}
