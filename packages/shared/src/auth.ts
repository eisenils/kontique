import { z } from 'zod';
import { FONTS, LANGUAGES, THEMES } from './constants.js';

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const newPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);
export const userNameSchema = z.string().trim().min(1).max(80);

function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const loginSchema = z.strictObject({
  email: emailSchema,
  // No minimum beyond "present": the login form must not reveal the password rules.
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});

export const updateMeSchema = z.strictObject({
  name: userNameSchema.optional(),
  language: z.enum(LANGUAGES).optional(),
  theme: z.enum(THEMES).optional(),
  font: z.enum(FONTS).optional(),
  timezone: z.string().max(64).refine(isTimezone).optional(),
  /** Marks the first-run flow as done (finished or skipped). */
  onboarded: z.literal(true).optional(),
});

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(PASSWORD_MAX_LENGTH),
  newPassword: newPasswordSchema,
});

export const meSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  role: z.enum(['OWNER', 'MEMBER']),
  language: z.enum(LANGUAGES),
  theme: z.enum(THEMES),
  font: z.enum(FONTS),
  timezone: z.string(),
  onboardedAt: z.string().nullable(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type Me = z.infer<typeof meSchema>;
