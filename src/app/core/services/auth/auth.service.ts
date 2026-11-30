import { Service, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, firstValueFrom, of, tap } from 'rxjs';
import { LoginCredentials } from '../../domain/models/auth.models';
import { AuthApi, TenantMismatchError } from '../../domain/ports/auth-api.port';
import { TenantService } from '../tenant/tenant.service';
import { SessionService } from './session.service';

@Service()
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly tenant = inject(TenantService);

  /**
   * Signs in on the tenant of the page's subdomain. Rejects with `InvalidCredentialsError`, `TenantUnavailableError`
   * (the tenant is not operating), `TenantMismatchError` (the token is for another tenant) or the transport error.
   */
  async login(credentials: LoginCredentials, remember: boolean): Promise<void> {
    const slug = this.tenant.slug();
    const session = await firstValueFrom(this.api.login(slug ? { ...credentials, tenant: slug } : credentials));
    // The host decides which tenant this page is for; a token for another one is never kept.
    if (this.tenant.isResolved() && session.tenantCode !== this.tenant.code()) throw new TenantMismatchError();
    this.session.start(session, remember);
  }

  /** Always ends the local session, even when the server call fails. */
  async logout(): Promise<void> {
    await firstValueFrom(this.api.logout().pipe(catchError(() => of(undefined))));
    this.session.end();
    await this.router.navigate(['/login']);
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.api.requestPasswordReset(email);
  }
}
