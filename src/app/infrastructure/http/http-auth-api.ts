import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { API_URL } from '../../core/config/api-url';
import { AuthSession, LoginCredentials } from '../../core/domain/models/auth.models';
import { AuthApi, InvalidCredentialsError, TenantUnavailableError } from '../../core/domain/ports/auth-api.port';

/** The claims container.API puts in the token: `sub` is the user id. */
interface TokenClaims {
  sub: string;
  email: string;
  tenantCode: string;
  modules: string[];
}

function readClaims(token: string): TokenClaims {
  const payload = token.split('.')[1];
  if (!payload) throw new Error('The login response is not a JWT');
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
  const { sub, email, tenantCode, modules } = (claims ?? {}) as Partial<Record<keyof TokenClaims, unknown>>;
  if (typeof sub !== 'string' || typeof email !== 'string') throw new Error('The token has no user claims');
  if (typeof tenantCode !== 'string' || tenantCode === '') throw new Error('The token has no tenant');
  const enabled = Array.isArray(modules) ? modules.filter((code): code is string => typeof code === 'string') : [];
  return { sub, email, tenantCode, modules: enabled };
}

/** container.API adapter. Only the login exists on the server so far. */
@Injectable()
export class HttpAuthApi extends AuthApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  override login(credentials: LoginCredentials): Observable<AuthSession> {
    // The API answers with the bare token string, not JSON.
    return this.http.post(`${this.apiUrl}/auth/login`, credentials, { responseType: 'text' }).pipe(
      map((token) => {
        const { sub, email, tenantCode, modules } = readClaims(token);
        return { token, user: { id: sub, name: email.split('@')[0], email }, tenantCode, modules };
      }),
      // The API rejects a wrong email or password with 400, and a tenant that is not operating with 403.
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          if (error.status === 400 || error.status === 401) return throwError(() => new InvalidCredentialsError());
          if (error.status === 403) return throwError(() => new TenantUnavailableError());
        }
        return throwError(() => error);
      }),
    );
  }

  /** The server keeps no session: the token simply stops being sent. */
  override logout(): Observable<void> {
    return of(undefined);
  }

  /** No endpoint yet; it completes without telling whether the email has an account. */
  override requestPasswordReset(): Observable<void> {
    return of(undefined);
  }
}
