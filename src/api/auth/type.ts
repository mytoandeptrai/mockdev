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
