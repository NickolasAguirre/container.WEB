import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthSession } from '../../domain/models/auth.models';
import { AuthApi, TenantMismatchError } from '../../domain/ports/auth-api.port';
import { TenantService } from '../tenant/tenant.service';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';

const session = (tenantCode: string): AuthSession => ({
  token: 't',
  user: { id: '1', name: 'Ana', email: 'ana@example.com' },
  tenantCode,
  modules: ['bot'],
});

describe('AuthService.login', () => {
  const login = vi.fn();

  function setup(slug: string | null, resolvedCode: string | null, tokenTenant: string) {
    localStorage.clear();
    sessionStorage.clear();
    login.mockReset().mockReturnValue(of(session(tokenTenant)));
    const tenant = {
      slug: () => slug,
      isResolved: () => resolvedCode !== null,
      code: () => resolvedCode ?? 'default',
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { login, logout: vi.fn(), requestPasswordReset: vi.fn() } },
        { provide: TenantService, useValue: tenant },
      ],
    });
    return { auth: TestBed.inject(AuthService), current: TestBed.inject(SessionService) };
  }

  it('sends the subdomain as the tenant and keeps a token of that tenant', async () => {
    const { auth, current } = setup('sonrisa', 'sonrisa', 'sonrisa');
    await auth.login({ email: 'ana@example.com', password: 'x' }, false);

    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'x', tenant: 'sonrisa' });
    expect(current.tenantCode()).toBe('sonrisa');
  });

  it('does not send a tenant on a bare host', async () => {
    const { auth } = setup(null, null, 'default');
    await auth.login({ email: 'ana@example.com', password: 'x' }, false);

    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'x' });
  });

  it('refuses a token that belongs to another tenant than the host', async () => {
    const { auth, current } = setup('sonrisa', 'sonrisa', 'bella');

    await expect(auth.login({ email: 'ana@example.com', password: 'x' }, false)).rejects.toBeInstanceOf(TenantMismatchError);
    expect(current.isAuthenticated()).toBe(false);
  });
});
