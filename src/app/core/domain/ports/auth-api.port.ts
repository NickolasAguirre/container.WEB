import { Observable } from 'rxjs';
import { AuthSession, LoginCredentials } from '../models/auth.models';

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid credentials');
    this.name = 'InvalidCredentialsError';
  }
}

export abstract class AuthApi {
  /** Errors with `InvalidCredentialsError` when the email or password is wrong. */
  abstract login(credentials: LoginCredentials): Observable<AuthSession>;
  abstract logout(): Observable<void>;
  /** Always completes: callers must not learn whether the email has an account. */
  abstract requestPasswordReset(email: string): Observable<void>;
}
