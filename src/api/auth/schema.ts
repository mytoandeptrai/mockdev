import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;

export interface ILoginSchemaMessages {
  invalidEmail: string;
  passwordRequired: string;
}

/** Built per locale on the client (translated messages); the Route Handler validates with the same rules. */
export const createLoginSchema = (messages: ILoginSchemaMessages) =>
  z.object({
    email: z.email(messages.invalidEmail),
    password: z.string().min(1, messages.passwordRequired),
  });

export type LoginFormData = z.input<ReturnType<typeof createLoginSchema>>;

export interface IRegisterSchemaMessages {
  invalidEmail: string;
  nameRequired: string;
  passwordTooShort: string;
  passwordMismatch: string;
}

const registerFields = (messages: Omit<IRegisterSchemaMessages, 'passwordMismatch'>) => ({
  fullName: z.string().trim().min(2, messages.nameRequired).max(80),
  email: z.email(messages.invalidEmail),
  password: z.string().min(PASSWORD_MIN_LENGTH, messages.passwordTooShort).max(72),
});

/** Body accepted by `POST /api/auth/register`. */
export const createRegisterBodySchema = (messages: Omit<IRegisterSchemaMessages, 'passwordMismatch'>) =>
  z.object(registerFields(messages));

/** Register form: the body plus a password confirmation that never leaves the browser. */
export const createRegisterSchema = (messages: IRegisterSchemaMessages) =>
  z
    .object({ ...registerFields(messages), confirmPassword: z.string() })
    .refine((data) => data.password === data.confirmPassword, {
      path: ['confirmPassword'],
      message: messages.passwordMismatch,
    });

export type RegisterFormData = z.input<ReturnType<typeof createRegisterSchema>>;
