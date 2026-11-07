import { Service, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, firstValueFrom, of, tap } from 'rxjs';
import { LoginCredentials } from '../../domain/models/auth.models';
import { AuthApi } from '../../domain/ports/auth-api.port';
import { SessionService } from './session.service';

@Service()
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  /** Rejects with `InvalidCredentialsError` (or the transport error) when the sign-in fails. */
  async login(credentials: LoginCredentials, remember: boolean): Promise<void> {
    const session = await firstValueFrom(this.api.login(credentials));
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
