import { Observable } from 'rxjs';
import { AuthSession, LoginCredentials } from '../models/auth.models';

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid credentials');
    this.name = 'InvalidCredentialsError';
  }
}

/** The tenant is not operating (suspended, retired or pending): the API answers 403. */
export class TenantUnavailableError extends Error {
  constructor() {
    super('Tenant unavailable');
    this.name = 'TenantUnavailableError';
  }
}

/** The token belongs to a different tenant than the host the page was opened on. */
export class TenantMismatchError extends Error {
  constructor() {
    super('The session belongs to another tenant');
    this.name = 'TenantMismatchError';
  }
}

export abstract class AuthApi {
  /** Errors with `InvalidCredentialsError` when the email or password is wrong. */
  abstract login(credentials: LoginCredentials): Observable<AuthSession>;
  abstract logout(): Observable<void>;
  /** Always completes: callers must not learn whether the email has an account. */
  abstract requestPasswordReset(email: string): Observable<void>;
}
