export interface ILoginBody {
  email: string;
  password: string;
}

/** The BFF keeps the session in httpOnly cookies, so the browser only learns that the login worked. */
export interface ILoginResponse {
  authenticated: true;
}

export interface IRegisterBody extends ILoginBody {
  fullName: string;
}

export interface IRegisterResponse {
  /** `true` when Supabase sent a confirmation email: the user must confirm before signing in. */
  needsEmailConfirmation: boolean;
}

/** `code` of the auth errors the UI translates (sent in the error body). */
export const AUTH_ERROR_CODES = {
  EMAIL_NOT_CONFIRMED: 'email_not_confirmed',
  ACCOUNT_BLOCKED: 'account_blocked',
  EMAIL_TAKEN: 'email_taken',
  WEAK_PASSWORD: 'weak_password',
} as const;

/** The signed-in account, as the server layout hands it to the shell. */
export interface ICurrentUser {
  id: string;
  email: string;
  fullName: string | null;
  role: 'USER' | 'ADMIN';
}

export interface ISessionResponse {
  signedIn: boolean;
}
