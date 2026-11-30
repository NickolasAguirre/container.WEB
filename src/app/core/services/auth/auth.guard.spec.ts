import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard, guestGuard, safeReturnUrl } from './auth.guard';
import { SessionService } from './session.service';

describe('route guards', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function run(guard: CanActivateFn, url = '/numbers') {
    return TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));
  }

  function signIn(): void {
    TestBed.inject(SessionService).start({ token: 't', user: { id: '1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'default', modules: ['bot'] }, false);
  }

  it('authGuard sends signed-out visitors to the login with the page they wanted', () => {
    const result = run(authGuard, '/numbers');
    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fnumbers');
  });

  it('authGuard lets signed-in users through', () => {
    signIn();
    expect(run(authGuard)).toBe(true);
  });

  it('guestGuard redirects signed-in users to the home page', () => {
    signIn();
    const result = run(guestGuard);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/');
  });

  it('guestGuard lets signed-out visitors see the login', () => {
    expect(run(guestGuard)).toBe(true);
  });
});

describe('safeReturnUrl', () => {
  it('keeps in-app paths', () => {
    expect(safeReturnUrl('/conversations?tab=1')).toBe('/conversations?tab=1');
  });

  it('falls back to the home page for anything that could leave the app', () => {
    expect(safeReturnUrl(undefined)).toBe('/');
    expect(safeReturnUrl('https://evil.example')).toBe('/');
    expect(safeReturnUrl('//evil.example')).toBe('/');
  });
});
